import Foundation

extension APIClient {
    func accountSnapshot() async throws -> AccountSnapshot {
        try await request(path: "users/me/profile", method: "GET", body: nil, authenticated: true)
    }

    func privacySettings() async throws -> PrivacySettings {
        try await request(path: "users/me/privacy", method: "GET", body: nil, authenticated: true)
    }

    func accountPreferences() async throws -> AccountPreferences {
        try await request(path: "users/me/preferences", method: "GET", body: nil, authenticated: true)
    }

    func notificationPreferences() async throws -> NotificationPreferences {
        try await request(path: "notifications/preferences/me", method: "GET", body: nil, authenticated: true)
    }

    func updateProfile(
        fullName: String,
        displayName: String,
        gender: String,
        birthDate: String?,
        countryCode: String,
        city: String,
        biography: String
    ) async throws -> AccountSnapshot {
        let payload: [String: Any] = [
            "fullName": fullName,
            "displayName": nullableString(displayName),
            "gender": gender,
            "birthDate": birthDate.map { $0 as Any } ?? NSNull(),
            "countryCode": nullableString(countryCode.uppercased()),
            "city": nullableString(city),
            "biography": nullableString(biography)
        ]
        let body = try JSONSerialization.data(withJSONObject: payload)
        _ = try await perform(
            path: "users/me/profile",
            method: "PATCH",
            body: body,
            authenticated: true
        )
        return try await accountSnapshot()
    }

    func updatePrivacy(_ value: PrivacySettings) async throws -> PrivacySettings {
        let body = try encoder.encode(value)
        return try await request(
            path: "users/me/privacy",
            method: "PATCH",
            body: body,
            authenticated: true
        )
    }

    func updateAccountPreferences(_ value: AccountPreferences) async throws -> AccountPreferences {
        let body = try encoder.encode(value)
        return try await request(
            path: "users/me/preferences",
            method: "PATCH",
            body: body,
            authenticated: true
        )
    }

    func updateNotificationPreferences(
        pushEnabled: Bool,
        emailEnabled: Bool,
        smsEnabled: Bool,
        inAppEnabled: Bool,
        quranReminders: Bool,
        memorizationReminders: Bool,
        khatmahReminders: Bool,
        securityAlerts: Bool,
        announcements: Bool,
        marketingMessages: Bool,
        quietHoursEnabled: Bool,
        quietHoursStart: String,
        quietHoursEnd: String
    ) async throws -> NotificationPreferences {
        let payload: [String: Any] = [
            "pushEnabled": pushEnabled,
            "emailEnabled": emailEnabled,
            "smsEnabled": smsEnabled,
            "inAppEnabled": inAppEnabled,
            "quranReminders": quranReminders,
            "memorizationReminders": memorizationReminders,
            "khatmahReminders": khatmahReminders,
            "securityAlerts": securityAlerts,
            "announcements": announcements,
            "marketingMessages": marketingMessages,
            "quietHoursEnabled": quietHoursEnabled,
            "quietHoursStart": quietHoursStart,
            "quietHoursEnd": quietHoursEnd
        ]
        let body = try JSONSerialization.data(withJSONObject: payload)
        return try await request(
            path: "notifications/preferences/me",
            method: "PATCH",
            body: body,
            authenticated: true
        )
    }

    func searchMembers(query: String, cursor: String? = nil, limit: Int = 20) async throws -> MemberSearchPage {
        let safeLimit = min(max(limit, 1), 50)
        var components = URLComponents()
        components.queryItems = [
            URLQueryItem(name: "q", value: query),
            URLQueryItem(name: "limit", value: String(safeLimit))
        ]
        if let cursor, !cursor.isEmpty {
            components.queryItems?.append(URLQueryItem(name: "cursor", value: cursor))
        }
        let queryString = components.percentEncodedQuery ?? ""
        return try await request(
            path: "members/search?\(queryString)",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func memberProfile(publicId: String) async throws -> MemberPublicProfile {
        try await request(
            path: "members/\(pathComponent(publicId))",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func blockedMembers() async throws -> [BlockedMember] {
        try await request(path: "users/me/blocks", method: "GET", body: nil, authenticated: true)
    }

    func blockMember(publicId: String, reason: String? = nil) async throws -> BlockResult {
        let cleanReason = reason?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        let payload: [String: Any] = cleanReason.isEmpty ? [:] : ["reason": cleanReason]
        let body = try JSONSerialization.data(withJSONObject: payload)
        return try await request(
            path: "users/me/blocks/\(pathComponent(publicId))",
            method: "POST",
            body: body,
            authenticated: true
        )
    }

    func unblockMember(publicId: String) async throws -> BlockResult {
        try await request(
            path: "users/me/blocks/\(pathComponent(publicId))",
            method: "DELETE",
            body: nil,
            authenticated: true
        )
    }

    func openDirectConversation(publicId: String) async throws -> DirectConversation {
        try await request(
            path: "conversations/direct/\(pathComponent(publicId))",
            method: "POST",
            body: nil,
            authenticated: true
        )
    }

    func conversations(cursor: String? = nil, limit: Int = 30) async throws -> ConversationPage {
        let safeLimit = min(max(limit, 1), 50)
        var components = URLComponents()
        components.queryItems = [URLQueryItem(name: "limit", value: String(safeLimit))]
        if let cursor, !cursor.isEmpty {
            components.queryItems?.append(URLQueryItem(name: "cursor", value: cursor))
        }
        return try await request(
            path: "conversations?\(components.percentEncodedQuery ?? "")",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func directMessages(conversationPublicId: String, cursor: String? = nil, limit: Int = 50) async throws -> DirectMessagePage {
        let safeLimit = min(max(limit, 1), 100)
        var components = URLComponents()
        components.queryItems = [URLQueryItem(name: "limit", value: String(safeLimit))]
        if let cursor, !cursor.isEmpty {
            components.queryItems?.append(URLQueryItem(name: "cursor", value: cursor))
        }
        return try await request(
            path: "conversations/\(pathComponent(conversationPublicId))/messages?\(components.percentEncodedQuery ?? "")",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func sendDirectMessage(conversationPublicId: String, text: String) async throws -> DirectMessage {
        let body = try encoder.encode(["body": text])
        return try await request(
            path: "conversations/\(pathComponent(conversationPublicId))/messages",
            method: "POST",
            body: body,
            authenticated: true
        )
    }

    func markConversationRead(conversationPublicId: String) async throws {
        _ = try await perform(
            path: "conversations/\(pathComponent(conversationPublicId))/read",
            method: "PATCH",
            body: nil,
            authenticated: true
        )
    }

    private func nullableString(_ value: String) -> Any {
        let trimmed = value.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? NSNull() : trimmed
    }

    private func pathComponent(_ value: String) -> String {
        value.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? value
    }
}
