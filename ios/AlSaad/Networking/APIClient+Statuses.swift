import Foundation

extension APIClient {
    func memberStatusFeed() async throws -> [MemberStatusItem] {
        try await request(
            path: "statuses/feed",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func myMemberStatuses() async throws -> [MemberStatusItem] {
        try await request(
            path: "statuses/me",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func createMemberStatus(kind: MemberStatusKind, body: String) async throws -> MemberStatusItem {
        let payload = ["kind": kind.rawValue, "body": body]
        let data = try encoder.encode(payload)
        return try await request(
            path: "statuses",
            method: "POST",
            body: data,
            authenticated: true
        )
    }

    func deleteMemberStatus(publicId: String) async throws {
        _ = try await perform(
            path: "statuses/\(publicId)",
            method: "DELETE",
            body: nil,
            authenticated: true
        )
    }
}
