import Foundation

extension APIClient {
    func notifications(unreadOnly: Bool = false) async throws -> [SaadNotification] {
        try await request(
            path: "notifications?unreadOnly=\(unreadOnly ? "true" : "false")",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func notificationUnreadCount() async throws -> NotificationUnreadCount {
        try await request(
            path: "notifications/unread-count",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func markNotificationRead(id: String) async throws {
        _ = try await perform(
            path: "notifications/\(communityPath(id))/read",
            method: "PATCH",
            body: nil,
            authenticated: true
        )
    }

    func markAllNotificationsRead() async throws {
        _ = try await perform(
            path: "notifications/read-all",
            method: "PATCH",
            body: nil,
            authenticated: true
        )
    }

    func archiveNotification(id: String) async throws {
        _ = try await perform(
            path: "notifications/\(communityPath(id))/archive",
            method: "PATCH",
            body: nil,
            authenticated: true
        )
    }

    func memberGroups() async throws -> [MemberGroupSummary] {
        try await request(path: "groups", method: "GET", body: nil, authenticated: true)
    }

    func memberGroup(publicId: String) async throws -> MemberGroupDetail {
        try await request(
            path: "groups/\(communityPath(publicId))",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func createMemberGroup(name: String, description: String) async throws -> MemberGroupSummary {
        let cleanDescription = description.trimmingCharacters(in: .whitespacesAndNewlines)
        let payload: [String: Any] = [
            "name": name.trimmingCharacters(in: .whitespacesAndNewlines),
            "description": cleanDescription.isEmpty ? NSNull() : cleanDescription
        ]
        let body = try JSONSerialization.data(withJSONObject: payload)
        return try await request(
            path: "groups",
            method: "POST",
            body: body,
            authenticated: true
        )
    }

    func incomingGroupInvitations() async throws -> [GroupInvitation] {
        try await request(
            path: "group-invitations",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func acceptGroupInvitation(publicId: String) async throws -> GroupInvitationResponse {
        try await request(
            path: "group-invitations/\(communityPath(publicId))/accept",
            method: "POST",
            body: nil,
            authenticated: true
        )
    }

    func declineGroupInvitation(publicId: String) async throws -> GroupInvitationResponse {
        try await request(
            path: "group-invitations/\(communityPath(publicId))/decline",
            method: "POST",
            body: nil,
            authenticated: true
        )
    }

    func inviteMemberToGroup(
        groupPublicId: String,
        memberPublicId: String,
        message: String = ""
    ) async throws -> SentGroupInvitation {
        let clean = message.trimmingCharacters(in: .whitespacesAndNewlines)
        let payload: [String: Any] = clean.isEmpty ? [:] : ["message": clean]
        let body = try JSONSerialization.data(withJSONObject: payload)
        return try await request(
            path: "groups/\(communityPath(groupPublicId))/invitations/\(communityPath(memberPublicId))",
            method: "POST",
            body: body,
            authenticated: true
        )
    }

    func reportUser(
        publicId: String,
        reason: AbuseReportReason,
        details: String
    ) async throws -> AbuseReportResult {
        try await submitReport(
            path: "reports/users/\(communityPath(publicId))",
            reason: reason,
            details: details
        )
    }

    func reportMessage(
        publicId: String,
        reason: AbuseReportReason,
        details: String
    ) async throws -> AbuseReportResult {
        try await submitReport(
            path: "reports/messages/\(communityPath(publicId))",
            reason: reason,
            details: details
        )
    }

    func reportGroup(
        publicId: String,
        reason: AbuseReportReason,
        details: String
    ) async throws -> AbuseReportResult {
        try await submitReport(
            path: "reports/groups/\(communityPath(publicId))",
            reason: reason,
            details: details
        )
    }

    private func submitReport(
        path: String,
        reason: AbuseReportReason,
        details: String
    ) async throws -> AbuseReportResult {
        let clean = details.trimmingCharacters(in: .whitespacesAndNewlines)
        var payload: [String: Any] = ["reason": reason.rawValue]
        if !clean.isEmpty {
            payload["details"] = clean
        }
        let body = try JSONSerialization.data(withJSONObject: payload)
        return try await request(
            path: path,
            method: "POST",
            body: body,
            authenticated: true
        )
    }

    private func communityPath(_ value: String) -> String {
        value.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? value
    }
}
