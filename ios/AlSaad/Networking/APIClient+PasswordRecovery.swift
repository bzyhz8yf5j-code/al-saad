import Foundation

struct PasswordRecoveryRequestResult: Decodable, Sendable {
    let sent: Bool
    let expiresIn: Int
}

struct PasswordRecoveryResetResult: Decodable, Sendable {
    let reset: Bool
}

extension APIClient {
    func requestPasswordRecovery(identifier: String) async throws -> PasswordRecoveryRequestResult {
        let body = try encoder.encode(["identifier": identifier])
        return try await request(
            path: "otp/password/request",
            method: "POST",
            body: body,
            authenticated: false
        )
    }

    func resetPassword(identifier: String, code: String, newPassword: String) async throws -> PasswordRecoveryResetResult {
        let body = try encoder.encode([
            "identifier": identifier,
            "code": code,
            "newPassword": newPassword
        ])
        return try await request(
            path: "otp/password/reset",
            method: "POST",
            body: body,
            authenticated: false
        )
    }
}
