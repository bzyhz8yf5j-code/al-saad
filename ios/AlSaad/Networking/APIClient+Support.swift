import Foundation

extension APIClient {
    func supportRequests(limit: Int = 20) async throws -> [SupportRequestRecord] {
        let safeLimit = min(max(limit, 1), 50)
        return try await request(
            path: "support/requests?limit=\(safeLimit)",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func submitSupportRequest(_ requestValue: CreateSupportRequestPayload) async throws -> SupportRequestRecord {
        let body = try encoder.encode(requestValue)
        return try await request(
            path: "support/requests",
            method: "POST",
            body: body,
            authenticated: true
        )
    }
}
