import Foundation

extension APIClient {
    func ownReports() async throws -> [OwnAbuseReport] {
        try await request(path: "reports/me", method: "GET", body: nil, authenticated: true)
    }

    func ownModerationDecisions() async throws -> [MemberModerationDecision] {
        try await request(path: "reports/decisions/me", method: "GET", body: nil, authenticated: true)
    }

    func ownModerationAppeals() async throws -> [MemberModerationAppeal] {
        try await request(path: "reports/appeals/me", method: "GET", body: nil, authenticated: true)
    }

    func createModerationAppeal(reportPublicId: String, reason: String) async throws -> MemberModerationAppeal {
        let body = try encoder.encode(["reason": reason])
        return try await request(
            path: "reports/decisions/\(moderationPathComponent(reportPublicId))/appeal",
            method: "POST",
            body: body,
            authenticated: true
        )
    }

    func withdrawModerationAppeal(publicId: String) async throws -> WithdrawAppealResult {
        try await request(
            path: "reports/appeals/\(moderationPathComponent(publicId))",
            method: "DELETE",
            body: nil,
            authenticated: true
        )
    }

    private func moderationPathComponent(_ value: String) -> String {
        let allowed = CharacterSet.alphanumerics.union(CharacterSet(charactersIn: "_-"))
        return value.addingPercentEncoding(withAllowedCharacters: allowed) ?? ""
    }
}
