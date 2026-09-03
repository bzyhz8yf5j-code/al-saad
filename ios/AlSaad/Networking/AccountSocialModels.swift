import Foundation

struct AccountSnapshot: Decodable, Sendable {
    struct Profile: Decodable, Sendable {
        let publicId: String?
        let fullName: String?
        let displayName: String?
        let gender: String?
        let birthDate: String?
        let countryCode: String?
        let city: String?
        let avatarUrl: String?
        let biography: String?
    }

    let publicId: String
    let email: String?
    let phone: String?
    let status: String?
    let preferredLanguage: String?
    let timezone: String?
    let profileVisibility: String?
    let showFullName: Bool?
    let showBirthDate: Bool?
    let showGender: Bool?
    let showCountry: Bool?
    let showCity: Bool?
    let showBiography: Bool?
    let showOnlineStatus: Bool?
    let allowDirectMessages: Bool?
    let allowGroupInvites: Bool?
    let personalizationEnabled: Bool?
    let nearbyMosqueSuggestions: Bool?
    let lightModeEnabled: Bool?
    let contentSuggestionsEnabled: Bool?
    let profile: Profile?
}

struct PrivacySettings: Codable, Sendable {
    let profileVisibility: String
    let showFullName: Bool
    let showBirthDate: Bool
    let showGender: Bool
    let showCountry: Bool
    let showCity: Bool
    let showBiography: Bool
    let showOnlineStatus: Bool
    let allowDirectMessages: Bool
    let allowGroupInvites: Bool
}

struct AccountPreferences: Codable, Sendable {
    let preferredLanguage: String
    let timezone: String
    let personalizationEnabled: Bool
    let nearbyMosqueSuggestions: Bool
    let lightModeEnabled: Bool
    let contentSuggestionsEnabled: Bool
}

struct NotificationPreferences: Decodable, Sendable {
    let pushEnabled: Bool
    let emailEnabled: Bool
    let smsEnabled: Bool
    let inAppEnabled: Bool
    let quranReminders: Bool
    let memorizationReminders: Bool
    let khatmahReminders: Bool
    let securityAlerts: Bool
    let announcements: Bool
    let marketingMessages: Bool
    let quietHoursEnabled: Bool
    let quietHoursStart: String?
    let quietHoursEnd: String?
}

struct MemberSearchPage: Decodable, Sendable {
    let results: [MemberSearchResult]
    let nextCursor: String?
}

struct MemberSearchResult: Decodable, Identifiable, Sendable {
    var id: String { publicId }

    let publicId: String
    let displayName: String
    let fullName: String?
    let countryCode: String?
    let city: String?
    let avatarUrl: String?
    let joinedAt: String
    let canDirectMessage: Bool
    let canInviteToGroup: Bool
}

struct MemberPublicProfile: Decodable, Identifiable, Sendable {
    var id: String { publicId }

    let publicId: String
    let profilePublicId: String?
    let displayName: String
    let fullName: String?
    let birthDate: String?
    let gender: String?
    let countryCode: String?
    let city: String?
    let biography: String?
    let avatarUrl: String?
    let joinedAt: String
    let canDirectMessage: Bool
    let canInviteToGroup: Bool
}

struct BlockedMember: Decodable, Identifiable, Sendable {
    var id: String { publicId }

    let publicId: String
    let displayName: String
    let avatarUrl: String?
    let reason: String?
    let blockedAt: String
}

struct BlockResult: Decodable, Sendable {
    let blocked: Bool
    let publicId: String
}

struct ConversationParticipant: Decodable, Identifiable, Sendable {
    var id: String { publicId }

    let publicId: String
    let displayName: String
    let avatarUrl: String?
    let isOnline: Bool?
    let lastSeenAt: String?
}

struct DirectConversation: Decodable, Identifiable, Sendable {
    struct LastMessage: Decodable, Sendable {
        let publicId: String
        let sentByMe: Bool
        let kind: String?
        let body: String?
        let audioDurationMs: Int?
        let readAt: String?
        let createdAt: String
    }

    var id: String { publicId }

    let publicId: String
    let status: String
    let participant: ConversationParticipant
    let canSend: Bool?
    let relationshipBlocked: Bool?
    let unreadCount: Int?
    let lastMessage: LastMessage?
    let lastMessageAt: String?
    let createdAt: String
}

struct ConversationPage: Decodable, Sendable {
    let results: [DirectConversation]
    let nextCursor: String?
}

struct DirectMessage: Decodable, Identifiable, Sendable {
    var id: String { publicId }

    let publicId: String
    let conversationPublicId: String?
    let sentByMe: Bool
    let kind: String?
    let body: String?
    let audioDurationMs: Int?
    let audioUrl: String?
    let isDeleted: Bool?
    let readAt: String?
    let editedAt: String?
    let createdAt: String
}

struct DirectMessagePage: Decodable, Sendable {
    let conversationPublicId: String
    let messages: [DirectMessage]
    let nextCursor: String?
}

struct MemberPresence: Decodable, Sendable {
    let publicId: String
    let isOnline: Bool?
    let lastSeenAt: String?
}
