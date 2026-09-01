import Foundation

extension APIClient {
    func saadImpactCard() async throws -> SaadImpactPayload {
        try await request(
            path: "saad-card/me",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }
}
