import Foundation

extension APIClient {
    func mySaadSeeds(limit: Int = 50) async throws -> [SaadSeedRecord] {
        let safeLimit = min(max(limit, 1), 100)
        return try await request(
            path: "saad-seeds/me?limit=\(safeLimit)",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func approvedSaadSeeds(limit: Int = 24) async throws -> [ApprovedSaadSeed] {
        let safeLimit = min(max(limit, 1), 60)
        return try await request(
            path: "saad-seeds/approved?limit=\(safeLimit)",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func submitSaadSeed(_ requestValue: CreateSaadSeedRequest) async throws -> SaadSeedRecord {
        let body = try encoder.encode(requestValue)
        return try await request(
            path: "saad-seeds",
            method: "POST",
            body: body,
            authenticated: true
        )
    }
}
