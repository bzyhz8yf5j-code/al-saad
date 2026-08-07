import Foundation

struct SaadNotification: Decodable, Identifiable, Sendable {
    let id: String
    let publicId: String
    let type: String
    let priority: String
    let title: String
    let body: String
    let icon: String?
    let imageUrl: String?
    let actionUrl: String?
    let isRead: Bool
    let readAt: String?
    let isArchived: Bool
    let expiresAt: String?
    let createdAt: String
    let updatedAt: String
}

struct NotificationUnreadCount: Decodable, Sendable {
    let count: Int
}

struct GroupOwnerSummary: Decodable, Sendable {
    let publicId: String
    let displayName: String
}

struct MemberGroupSummary: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let name: String
    let description: String?
    let status: String
    let myRole: String
    let memberCount: Int
    let owner: GroupOwnerSummary?
    let joinedAt: String?
    let createdAt: String
}

struct MemberGroupMember: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let displayName: String
    let avatarUrl: String?
    let role: String
    let joinedAt: String
}

struct MemberGroupDetail: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let name: String
    let description: String?
    let status: String
    let myRole: String
    let joinedAt: String
    let createdAt: String
    let members: [MemberGroupMember]
}

struct GroupInvitationGroup: Decodable, Sendable {
    let publicId: String
    let name: String
    let description: String?
    let memberCount: Int
}

struct GroupInvitationInviter: Decodable, Sendable {
    let publicId: String
    let displayName: String
    let avatarUrl: String?
}

struct GroupInvitation: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let status: String
    let message: String?
    let expiresAt: String
    let createdAt: String
    let group: GroupInvitationGroup
    let inviter: GroupInvitationInviter
}

struct GroupInvitationResponse: Decodable, Sendable {
    let accepted: Bool?
    let declined: Bool?
    let invitationPublicId: String
    let groupPublicId: String
}

struct SentGroupInvitation: Decodable, Sendable {
    let publicId: String
    let groupPublicId: String
    let inviteePublicId: String
    let status: String
    let message: String?
    let expiresAt: String
    let createdAt: String
}

enum AbuseReportReason: String, CaseIterable, Hashable, Sendable {
    case spam = "SPAM"
    case harassment = "HARASSMENT"
    case hateOrAbuse = "HATE_OR_ABUSE"
    case impersonation = "IMPERSONATION"
    case inappropriateContent = "INAPPROPRIATE_CONTENT"
    case scamOrFraud = "SCAM_OR_FRAUD"
    case privacyViolation = "PRIVACY_VIOLATION"
    case other = "OTHER"

    var arabicName: String {
        switch self {
        case .spam: "محتوى مزعج أو متكرر"
        case .harassment: "مضايقة أو تنمّر"
        case .hateOrAbuse: "إساءة أو كراهية"
        case .impersonation: "انتحال شخصية"
        case .inappropriateContent: "محتوى غير مناسب"
        case .scamOrFraud: "احتيال أو خداع"
        case .privacyViolation: "انتهاك خصوصية"
        case .other: "سبب آخر"
        }
    }
}

struct AbuseReportResult: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let targetType: String
    let reason: String
    let status: String
    let priority: String
    let duplicate: Bool
    let createdAt: String
}
