import Foundation
import XCTest
@testable import AlSaad

final class APIClientAuthenticationTests: XCTestCase {
    override func tearDown() {
        StubURLProtocol.clear()
        super.tearDown()
    }

    func testConcurrentAuthenticatedRequestsShareOneRefresh() async throws {
        let stub = RefreshRotationStub()
        let tokenStore = InMemoryAuthTokenStore()
        let api = makeAPIClient(handler: stub.response, tokenStore: tokenStore)

        try tokenStore.setToken("stale-access", for: .accessToken)
        try tokenStore.setToken("single-use-refresh", for: .refreshToken)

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
        XCTAssertEqual(tokenStore.token(for: .accessToken), "rotated-access")
        XCTAssertEqual(tokenStore.token(for: .refreshToken), "rotated-refresh")
    }

    @MainActor
    func testRejectedRefreshSignsSessionOut() async throws {
        let stub = SessionExpirationStub()
        let tokenStore = InMemoryAuthTokenStore()
        let api = makeAPIClient(handler: stub.response, tokenStore: tokenStore)
        let session = SessionStore(api: api)

        try tokenStore.setToken("active-access", for: .accessToken)
        try tokenStore.setToken("rejected-refresh", for: .refreshToken)

        await session.restore()
        XCTAssertEqual(session.state, .signedIn)

        stub.rejectAuthentication()
        await session.refreshMember()

        XCTAssertEqual(session.state, .signedOut)
        XCTAssertNil(session.member)
        XCTAssertNil(tokenStore.token(for: .accessToken))
        XCTAssertNil(tokenStore.token(for: .refreshToken))
        XCTAssertEqual(session.message, "انتهت جلسة الدخول")
    }

    func testModerationIdentifierStaysInsideOnePathComponent() async throws {
        let stub = ModerationPathStub()
        let tokenStore = InMemoryAuthTokenStore()
        let api = makeAPIClient(handler: stub.response, tokenStore: tokenStore)

        try tokenStore.setToken("active-access", for: .accessToken)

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
        handler: @escaping (URLRequest) throws -> (Int, Data),
        tokenStore: InMemoryAuthTokenStore
    ) -> APIClient {
        StubURLProtocol.install(handler)
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [StubURLProtocol.self]
        let session = URLSession(configuration: configuration)
        return APIClient(
            session: session,
            baseURL: URL(string: "https://unit.alsaad.test/api/v1")!,
            tokenStore: tokenStore
        )
    }
}


// Isolates network/auth tests from simulator Keychain entitlements; the app
// still uses the real device Keychain through KeychainAuthenticationTokenStore.
private final class InMemoryAuthTokenStore: AuthenticationTokenStore, @unchecked Sendable {
    private let lock = NSLock()
    private var values: [KeychainStore.Key: String] = [:]

    func token(for key: KeychainStore.Key) -> String? {
        lock.lock()
        defer { lock.unlock() }
        return values[key]
    }

    func setToken(_ value: String, for key: KeychainStore.Key) throws {
        lock.lock()
        defer { lock.unlock() }
        values[key] = value
    }

    func removeToken(for key: KeychainStore.Key) {
        lock.lock()
        defer { lock.unlock() }
        values.removeValue(forKey: key)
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
