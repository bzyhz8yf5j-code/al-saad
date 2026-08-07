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
            path: "reports/decisions/\(moderationPath(reportPublicId))/appeal",
            method: "POST",
            body: body,
            authenticated: true
        )
    }

    func withdrawModerationAppeal(publicId: String) async throws -> WithdrawAppealResult {
        try await request(
            path: "reports/appeals/\(moderationPath(publicId))",
            method: "DELETE",
            body: nil,
            authenticated: true
        )
    }

    private func moderationPath(_ value: String) -> String {
        value.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? value
    }
}
