import Foundation

struct AccountRegistrationRequest: Encodable, Sendable {
    let email: String?
    let phone: String?
    let username: String
    let password: String
    let fullName: String
    let gender: String
    let birthDate: String
    let countryCode: String
    let city: String?
}

extension APIClient {
    func registerAccount(_ registration: AccountRegistrationRequest) async throws -> AuthenticationOutcome {
        let body = try encoder.encode(registration)
        let payload: AuthPayload = try await request(
            path: "auth/register",
            method: "POST",
            body: body,
            authenticated: false
        )

        if payload.requiresTwoFactor == true, let challenge = payload.challengeToken {
            return .twoFactor(challengeToken: challenge)
        }
        guard let access = payload.accessToken, let refresh = payload.refreshToken else {
            throw APIClientError.invalidResponse
        }
        try authTokens.setToken(access, for: .accessToken)
        try authTokens.setToken(refresh, for: .refreshToken)
        return .authenticated
    }
}
