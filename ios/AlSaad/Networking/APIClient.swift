import Foundation

enum APIClientError: LocalizedError {
    case invalidResponse
    case unauthenticated
    case backend(String)

    var errorDescription: String? {
        switch self {
        case .invalidResponse: "استجابة الخادم غير صالحة"
        case .unauthenticated: "انتهت جلسة الدخول"
        case .backend(let message): message
        }
    }
}

actor APIClient {
    static let shared = APIClient()

    private let session: URLSession
    private let baseURL: URL
    let encoder = JSONEncoder()
    private let decoder = JSONDecoder()
    private var refreshTask: Task<Void, Error>?

    init(
        session: URLSession = .shared,
        baseURL: URL = AppConfig.apiBaseURL
    ) {
        self.session = session
        self.baseURL = baseURL
    }

    func login(email: String, password: String) async throws -> AuthenticationOutcome {
        let body = try encoder.encode(["email": email, "password": password])
        let payload: AuthPayload = try await request(
            path: "auth/login",
            method: "POST",
            body: body,
            authenticated: false
        )
        return try persistAuthentication(payload)
    }

    func completeTwoFactor(challengeToken: String, code: String) async throws -> AuthenticationOutcome {
        let body = try encoder.encode(["challengeToken": challengeToken, "code": code])
        let payload: AuthPayload = try await request(
            path: "auth/2fa/login/verify",
            method: "POST",
            body: body,
            authenticated: false
        )
        return try persistAuthentication(payload)
    }

    func currentMember() async throws -> PublicMember {
        try await request(path: "auth/me", method: "GET", body: nil, authenticated: true)
    }

    func prayerSettings() async throws -> PrayerSettings {
        try await request(path: "prayer-times/settings", method: "GET", body: nil, authenticated: true)
    }

    func updatePrayerSettings(_ update: PrayerSettingsUpdate) async throws -> PrayerSettings {
        let body = try encoder.encode(update)
        return try await request(
            path: "prayer-times/settings",
            method: "PATCH",
            body: body,
            authenticated: true
        )
    }

    func prayerSchedule(days: Int = 7) async throws -> PrayerSchedule {
        let safeDays = min(max(days, 1), 7)
        return try await request(
            path: "prayer-times/schedule?days=\(safeDays)",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func securityOverview() async throws -> SecurityOverview {
        try await request(path: "security/overview", method: "GET", body: nil, authenticated: true)
    }

    func securitySessions() async throws -> [SecuritySession] {
        try await request(path: "security/sessions", method: "GET", body: nil, authenticated: true)
    }

    func securityDevices() async throws -> [SecurityDevice] {
        try await request(path: "security/devices", method: "GET", body: nil, authenticated: true)
    }

    func revokeSession(id: String) async throws {
        _ = try await perform(
            path: "security/sessions/\(id)/revoke",
            method: "POST",
            body: nil,
            authenticated: true
        )
    }

    func revokeOtherSessions() async throws {
        _ = try await perform(
            path: "security/sessions/revoke-others",
            method: "POST",
            body: nil,
            authenticated: true
        )
    }

    func updateDeviceTrust(id: String, isTrusted: Bool) async throws {
        let body = try encoder.encode(["isTrusted": isTrusted])
        _ = try await perform(
            path: "security/devices/\(id)/trust",
            method: "PATCH",
            body: body,
            authenticated: true
        )
    }

    func revokeDevice(id: String) async throws {
        _ = try await perform(
            path: "security/devices/\(id)/revoke",
            method: "POST",
            body: nil,
            authenticated: true
        )
    }

    func registerCurrentDevice(name: String, model: String, operatingSystem: String, osVersion: String) async throws {
        let identifier = try KeychainStore.stableDeviceIdentifier()
        let payload: [String: Any] = [
            "platform": "IOS",
            "deviceName": name,
            "deviceModel": model,
            "operatingSystem": operatingSystem,
            "osVersion": osVersion,
            "appVersion": AppConfig.applicationVersion,
            "deviceFingerprint": identifier,
            "isTrusted": false
        ]
        let body = try JSONSerialization.data(withJSONObject: payload)
        let _: DeviceRegistrationResponse = try await request(
            path: "security/devices",
            method: "POST",
            body: body,
            authenticated: true
        )
    }

    func avatarData(publicId: String) async throws -> Data {
        try await perform(
            path: "members/\(publicId)/avatar",
            method: "GET",
            body: nil,
            authenticated: true,
            accept: "image/*"
        )
    }

    func replaceAvatar(jpegData: Data) async throws -> PublicMember {
        let boundary = "AlSaadBoundary\(UUID().uuidString.replacingOccurrences(of: "-", with: ""))"
        var body = Data()
        body.appendString("--\(boundary)\r\n")
        body.appendString("Content-Disposition: form-data; name=\"avatar\"; filename=\"avatar.jpg\"\r\n")
        body.appendString("Content-Type: image/jpeg\r\n\r\n")
        body.append(jpegData)
        body.appendString("\r\n--\(boundary)--\r\n")

        _ = try await perform(
            path: "users/me/avatar",
            method: "POST",
            body: body,
            authenticated: true,
            contentType: "multipart/form-data; boundary=\(boundary)"
        )
        return try await currentMember()
    }

    func removeAvatar() async throws -> PublicMember {
        _ = try await perform(
            path: "users/me/avatar",
            method: "DELETE",
            body: nil,
            authenticated: true
        )
        return try await currentMember()
    }

    func logout() async {
        if let access = KeychainStore.string(for: .accessToken) {
            var request = URLRequest(url: url(path: "auth/logout"))
            request.httpMethod = "POST"
            request.setValue("Bearer \(access)", forHTTPHeaderField: "Authorization")
            _ = try? await session.data(for: request)
        }
        refreshTask?.cancel()
        refreshTask = nil
        clearAuthentication()
    }

    func hasRefreshToken() -> Bool {
        KeychainStore.string(for: .refreshToken) != nil
    }

    func restoreSession() async throws -> PublicMember {
        if KeychainStore.string(for: .accessToken) == nil {
            try await refreshAuthentication()
        }
        return try await currentMember()
    }

    private func persistAuthentication(_ payload: AuthPayload) throws -> AuthenticationOutcome {
        if payload.requiresTwoFactor == true, let challenge = payload.challengeToken {
            return .twoFactor(challengeToken: challenge)
        }
        guard let access = payload.accessToken, let refresh = payload.refreshToken else {
            throw APIClientError.invalidResponse
        }
        try KeychainStore.set(access, for: .accessToken)
        try KeychainStore.set(refresh, for: .refreshToken)
        return .authenticated
    }

    private func refreshAuthentication() async throws {
        if let refreshTask {
            try await refreshTask.value
            return
        }

        let task = Task<Void, Error> {
            try await self.performRefreshAuthentication()
        }
        refreshTask = task

        do {
            try await task.value
            refreshTask = nil
        } catch {
            refreshTask = nil
            throw error
        }
    }

    private func performRefreshAuthentication() async throws {
        do {
            guard let refreshToken = KeychainStore.string(for: .refreshToken) else {
                throw APIClientError.unauthenticated
            }
            let body = try encoder.encode(["refreshToken": refreshToken])
            let payload: AuthPayload = try await request(
                path: "auth/refresh",
                method: "POST",
                body: body,
                authenticated: false,
                mayRefresh: false
            )
            guard let access = payload.accessToken, let rotatedRefresh = payload.refreshToken else {
                throw APIClientError.invalidResponse
            }
            try KeychainStore.set(access, for: .accessToken)
            try KeychainStore.set(rotatedRefresh, for: .refreshToken)
        } catch APIClientError.unauthenticated {
            await expireAuthentication()
            throw APIClientError.unauthenticated
        } catch {
            throw error
        }
    }

    func request<Value: Decodable>(
        path: String,
        method: String,
        body: Data?,
        authenticated: Bool,
        mayRefresh: Bool = true
    ) async throws -> Value {
        let data = try await perform(
            path: path,
            method: method,
            body: body,
            authenticated: authenticated,
            mayRefresh: mayRefresh
        )
        guard !data.isEmpty else { throw APIClientError.invalidResponse }
        do {
            return try decoder.decode(APIEnvelope<Value>.self, from: data).data
        } catch {
            throw APIClientError.invalidResponse
        }
    }

    func perform(
        path: String,
        method: String,
        body: Data?,
        authenticated: Bool,
        mayRefresh: Bool = true,
        contentType: String? = nil,
        accept: String = "application/json"
    ) async throws -> Data {
        var request = URLRequest(url: url(path: path))
        request.httpMethod = method
        request.httpBody = body
        request.timeoutInterval = 20
        request.setValue(accept, forHTTPHeaderField: "Accept")
        if let contentType {
            request.setValue(contentType, forHTTPHeaderField: "Content-Type")
        } else if body != nil {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        }

        var accessTokenUsed: String?
        if authenticated {
            guard let token = KeychainStore.string(for: .accessToken) else {
                if mayRefresh {
                    try await refreshAuthentication()
                    return try await perform(
                        path: path,
                        method: method,
                        body: body,
                        authenticated: true,
                        mayRefresh: false,
                        contentType: contentType,
                        accept: accept
                    )
                }
                throw APIClientError.unauthenticated
            }
            accessTokenUsed = token
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw APIClientError.invalidResponse }

        if http.statusCode == 401, authenticated {
            if mayRefresh {
                if
                    let accessTokenUsed,
                    let currentAccessToken = KeychainStore.string(for: .accessToken),
                    currentAccessToken != accessTokenUsed
                {
                    return try await perform(
                        path: path,
                        method: method,
                        body: body,
                        authenticated: true,
                        mayRefresh: false,
                        contentType: contentType,
                        accept: accept
                    )
                }

                try await refreshAuthentication()
                return try await perform(
                    path: path,
                    method: method,
                    body: body,
                    authenticated: true,
                    mayRefresh: false,
                    contentType: contentType,
                    accept: accept
                )
            }

            await expireAuthentication()
            throw APIClientError.unauthenticated
        }

        if path == "auth/refresh", [401, 403].contains(http.statusCode) {
            throw APIClientError.unauthenticated
        }

        guard (200..<300).contains(http.statusCode) else {
            throw APIClientError.backend(Self.message(from: data))
        }
        return data
    }

    private func url(path: String) -> URL {
        let base = baseURL.absoluteString.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard let value = URL(string: "\(base)/\(path)") else {
            preconditionFailure("Invalid API path")
        }
        return value
    }

    private func expireAuthentication() async {
        clearAuthentication()
        await SessionExpirationCenter.shared.expire()
    }

    private func clearAuthentication() {
        KeychainStore.remove(.accessToken)
        KeychainStore.remove(.refreshToken)
    }

    private static func message(from data: Data) -> String {
        guard let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
        else { return "تعذر إكمال الطلب حالياً" }
        let envelope = object["error"] as? [String: Any]
        let message = object["message"] ?? envelope?["message"]
        let localized: [String: String] = [
            "Invalid credentials": "بيانات الدخول غير صحيحة",
            "Email, phone, or username is unavailable": "البريد أو الهاتف أو اسم المستخدم غير متاح",
            "Account is not available": "الحساب غير متاح حالياً",
            "Phone registration is temporarily unavailable; use email": "أضف بريداً إلكترونياً للاستعادة مع رقم الهاتف، أو سجّل بالبريد الإلكتروني.",
            "Email registration is temporarily unavailable; try again later": "إنشاء الحساب بالبريد غير متاح مؤقتاً؛ حاول لاحقاً.",
            "Internal server error": "الخدمة غير متاحة مؤقتاً؛ حاول مرة أخرى",
            "Too Many Requests": "محاولات كثيرة؛ انتظر قليلاً ثم أعد المحاولة"
        ]
        if let text = message as? String { return localized[text] ?? text }
        if let values = message as? [String] {
            return values.map { localized[$0] ?? $0 }.joined(separator: "، ")
        }
        return "تعذر إكمال الطلب حالياً"
    }
}

private struct DeviceRegistrationResponse: Decodable {
    let publicId: String
}

private extension Data {
    mutating func appendString(_ value: String) {
        if let data = value.data(using: .utf8) {
            append(data)
        }
    }
}
