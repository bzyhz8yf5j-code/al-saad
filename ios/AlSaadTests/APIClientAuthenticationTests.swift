import Foundation
import XCTest
@testable import AlSaad

final class APIClientAuthenticationTests: XCTestCase {
    override func tearDown() {
        StubURLProtocol.clear()
        KeychainStore.remove(.accessToken)
        KeychainStore.remove(.refreshToken)
        super.tearDown()
    }

    func testNestedRegistrationErrorShowsRecoveryGuidance() async throws {
        let api = makeAPIClient { _ in
            (503, Data(#"{"success":false,"error":{"statusCode":503,"message":"Phone registration is temporarily unavailable; use email"}}"#.utf8))
        }
        do {
            _ = try await api.perform(path: "auth/register", method: "POST", body: nil, authenticated: false)
            XCTFail("Expected unavailable registration error")
        } catch {
            XCTAssertEqual(error.localizedDescription, "أضف بريداً إلكترونياً للاستعادة مع رقم الهاتف، أو سجّل بالبريد الإلكتروني.")
        }
    }

    func testConcurrentAuthenticatedRequestsShareOneRefresh() async throws {
        let stub = RefreshRotationStub()
        let api = makeAPIClient(handler: stub.response)

        try KeychainStore.set("stale-access", for: .accessToken)
        try KeychainStore.set("single-use-refresh", for: .refreshToken)

        async let first = api.perform(
            path: "protected/one",
            method: "GET",
            body: nil,
            authenticated: true
        )
        async let second = api.perform(
            path: "protected/two",
            method: "GET",
            body: nil,
            authenticated: true
        )
        async let third = api.perform(
            path: "protected/three",
            method: "GET",
            body: nil,
            authenticated: true
        )

        _ = try await (first, second, third)

        XCTAssertEqual(stub.refreshCallCount, 1)
        XCTAssertEqual(stub.successfulProtectedCallCount, 3)
        XCTAssertEqual(KeychainStore.string(for: .accessToken), "rotated-access")
        XCTAssertEqual(KeychainStore.string(for: .refreshToken), "rotated-refresh")
    }

    @MainActor
    func testRejectedRefreshSignsSessionOut() async throws {
        let stub = SessionExpirationStub()
        let api = makeAPIClient(handler: stub.response)
        let session = SessionStore(api: api)

        try KeychainStore.set("active-access", for: .accessToken)
        try KeychainStore.set("rejected-refresh", for: .refreshToken)

        await session.restore()
        XCTAssertEqual(session.state, .signedIn)

        stub.rejectAuthentication()
        await session.refreshMember()

        XCTAssertEqual(session.state, .signedOut)
        XCTAssertNil(session.member)
        XCTAssertNil(KeychainStore.string(for: .accessToken))
        XCTAssertNil(KeychainStore.string(for: .refreshToken))
        XCTAssertEqual(session.message, "انتهت جلسة الدخول")
    }

    func testModerationIdentifierStaysInsideOnePathComponent() async throws {
        let stub = ModerationPathStub()
        let api = makeAPIClient(handler: stub.response)

        try KeychainStore.set("active-access", for: .accessToken)

        let appeal = try await api.createModerationAppeal(
            reportPublicId: "rpt/../admin?scope#fragment%",
            reason: "أطلب مراجعة القرار مرة أخرى."
        )

        XCTAssertEqual(appeal.publicId, "apl_safe")
        XCTAssertTrue(
            stub.requestURL.contains(
                "reports/decisions/rpt%2F%2E%2E%2Fadmin%3Fscope%23fragment%25/appeal"
            )
        )
        XCTAssertFalse(stub.requestURL.contains("/../admin"))
    }

    private func makeAPIClient(
        handler: @escaping (URLRequest) throws -> (Int, Data)
    ) -> APIClient {
        StubURLProtocol.install(handler)
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [StubURLProtocol.self]
        let session = URLSession(configuration: configuration)
        return APIClient(
            session: session,
            baseURL: URL(string: "https://unit.alsaad.test/api/v1")!
        )
    }
}

private enum StubError: Error {
    case missingHandler
    case unexpectedRequest(String)
}

private final class StubURLProtocol: URLProtocol {
    private static let lock = NSLock()
    private static var handler: ((URLRequest) throws -> (Int, Data))?

    static func install(_ handler: @escaping (URLRequest) throws -> (Int, Data)) {
        lock.lock()
        self.handler = handler
        lock.unlock()
    }

    static func clear() {
        lock.lock()
        handler = nil
        lock.unlock()
    }

    override class func canInit(with request: URLRequest) -> Bool {
        true
    }

    override class func canonicalRequest(for request: URLRequest) -> URLRequest {
        request
    }

    override func startLoading() {
        do {
            Self.lock.lock()
            let handler = Self.handler
            Self.lock.unlock()
            guard let handler else { throw StubError.missingHandler }

            let (statusCode, data) = try handler(request)
            guard let url = request.url,
                  let response = HTTPURLResponse(
                    url: url,
                    statusCode: statusCode,
                    httpVersion: nil,
                    headerFields: ["Content-Type": "application/json"]
                  )
            else {
                throw StubError.unexpectedRequest("Invalid response URL")
            }

            client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: data)
            client?.urlProtocolDidFinishLoading(self)
        } catch {
            client?.urlProtocol(self, didFailWithError: error)
        }
    }

    override func stopLoading() {}
}

private final class RefreshRotationStub {
    private let lock = NSLock()
    private var refreshCalls = 0
    private var successfulProtectedCalls = 0

    var refreshCallCount: Int {
        lock.lock()
        defer { lock.unlock() }
        return refreshCalls
    }

    var successfulProtectedCallCount: Int {
        lock.lock()
        defer { lock.unlock() }
        return successfulProtectedCalls
    }

    func response(for request: URLRequest) throws -> (Int, Data) {
        guard let url = request.url else {
            throw StubError.unexpectedRequest("Missing URL")
        }

        if url.path.hasSuffix("/auth/refresh") {
            lock.lock()
            refreshCalls += 1
            lock.unlock()
            Thread.sleep(forTimeInterval: 0.05)
            return (
                200,
                Data(#"{"data":{"accessToken":"rotated-access","refreshToken":"rotated-refresh","expiresIn":900}}"#.utf8)
            )
        }

        if url.path.contains("/protected/") {
            let authorization = request.value(forHTTPHeaderField: "Authorization")
            if authorization == "Bearer stale-access" {
                Thread.sleep(forTimeInterval: 0.02)
                return (401, Data(#"{"message":"Unauthorized"}"#.utf8))
            }
            if authorization == "Bearer rotated-access" {
                lock.lock()
                successfulProtectedCalls += 1
                lock.unlock()
                return (200, Data("{}".utf8))
            }
        }

        throw StubError.unexpectedRequest(url.absoluteString)
    }
}

private final class SessionExpirationStub {
    private let lock = NSLock()
    private var shouldReject = false

    func rejectAuthentication() {
        lock.lock()
        shouldReject = true
        lock.unlock()
    }

    func response(for request: URLRequest) throws -> (Int, Data) {
        guard let url = request.url else {
            throw StubError.unexpectedRequest("Missing URL")
        }

        lock.lock()
        let reject = shouldReject
        lock.unlock()

        if url.path.hasSuffix("/auth/me") {
            if reject {
                return (401, Data(#"{"message":"Unauthorized"}"#.utf8))
            }
            return (
                200,
                Data(#"{"data":{"publicId":"usr_test","email":"test@alsaad.local","profile":null}}"#.utf8)
            )
        }

        if url.path.hasSuffix("/auth/refresh"), reject {
            return (401, Data(#"{"message":"Invalid refresh token"}"#.utf8))
        }

        if url.path.hasSuffix("/security/devices") {
            return (201, Data(#"{"data":{"publicId":"dev_test"}}"#.utf8))
        }

        throw StubError.unexpectedRequest(url.absoluteString)
    }
}

private final class ModerationPathStub {
    private let lock = NSLock()
    private var capturedURL = ""

    var requestURL: String {
        lock.lock()
        defer { lock.unlock() }
        return capturedURL
    }

    func response(for request: URLRequest) throws -> (Int, Data) {
        guard let url = request.url else {
            throw StubError.unexpectedRequest("Missing URL")
        }

        lock.lock()
        capturedURL = url.absoluteString
        lock.unlock()

        return (
            201,
            Data(
                #"""
                {
                  "data": {
                    "publicId": "apl_safe",
                    "status": "OPEN",
                    "reason": "أطلب مراجعة القرار مرة أخرى.",
                    "submittedAt": "2026-08-26T10:00:00.000Z",
                    "reviewStartedAt": null,
                    "resolvedAt": null,
                    "outcomeNote": null,
                    "report": {
                      "publicId": "rpt_safe",
                      "targetType": "DIRECT_MESSAGE",
                      "reason": "OTHER",
                      "resolutionAction": "CONTENT_REMOVED",
                      "resolvedAt": "2026-08-26T09:00:00.000Z",
                      "overturnedAt": null
                    }
                  }
                }
                """#.utf8
            )
        )
    }
}
