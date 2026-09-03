import Foundation

extension APIClient {
    func recentMosques(limit: Int = 40) async throws -> [NearbyMosque] {
        let safeLimit = min(max(limit, 1), 100)
        return try await request(
            path: "mosques/recent?limit=\(safeLimit)",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func nearbyMosques(
        coordinate: NearbyCoordinate,
        radiusKm: Int = 20,
        limit: Int = 50
    ) async throws -> [NearbyMosque] {
        let safeRadius = min(max(radiusKm, 1), 50)
        let safeLimit = min(max(limit, 1), 100)
        let latitude = String(coordinate.latitude)
        let longitude = String(coordinate.longitude)
        return try await request(
            path: "mosques/nearby?lat=\(latitude)&lng=\(longitude)&radiusKm=\(safeRadius)&limit=\(safeLimit)",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func directoryMosques(
        coordinate: NearbyCoordinate,
        radiusKm: Int = 12,
        limit: Int = 70
    ) async throws -> NearbyMosqueDirectoryResponse {
        let safeRadius = min(max(radiusKm, 1), 25)
        let safeLimit = min(max(limit, 1), 80)
        let latitude = String(coordinate.latitude)
        let longitude = String(coordinate.longitude)
        return try await request(
            path: "mosques/directory?lat=\(latitude)&lng=\(longitude)&radiusKm=\(safeRadius)&limit=\(safeLimit)",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func createMosque(_ requestValue: CreateNearbyMosqueRequest) async throws -> NearbyMosque {
        let body = try encoder.encode(requestValue)
        return try await request(
            path: "mosques",
            method: "POST",
            body: body,
            authenticated: true
        )
    }

    func confirmMosque(publicId: String) async throws -> NearbyMosqueConfirmation {
        guard Self.isValidMosquePublicId(publicId) else {
            throw APIClientError.invalidResponse
        }
        return try await request(
            path: "mosques/\(publicId)/confirm",
            method: "POST",
            body: Data("{}".utf8),
            authenticated: true
        )
    }

    nonisolated static func isValidMosquePublicId(_ value: String) -> Bool {
        value.range(
            of: #"^msq_[0-9a-f]{16}$"#,
            options: [.regularExpression, .caseInsensitive]
        ) != nil
    }
}

