import Foundation

struct FamilySummary: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let name: String
    let description: String?
    let myRole: String
    let memberCount: Int
    let reminderEnabled: Bool
    let reminderTime: String?
    let joinedAt: String
}

struct FamilyMember: Decodable, Identifiable, Sendable {
    var id: String { publicId ?? "hidden-\(displayName)-\(joinedAt)" }
    let publicId: String?
    let displayName: String
    let role: String
    let joinedAt: String
    let completedToday: Bool
    let completedAt: String?
}

struct FamilyTodayWird: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let title: String
    let body: String
    let dateKey: String
    let completionCount: Int
    let completedByViewer: Bool
}

struct FamilyDetail: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let name: String
    let description: String?
    let myRole: String
    let memberLimit: Int
    let reminderEnabled: Bool
    let reminderTime: String?
    let members: [FamilyMember]
    let todayWird: FamilyTodayWird?
}

struct FamilyInvitationFamily: Decodable, Sendable {
    let publicId: String
    let name: String
}

struct FamilyInvitationInviter: Decodable, Sendable {
    let publicId: String?
    let displayName: String
}

struct FamilyInvitation: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let family: FamilyInvitationFamily
    let inviter: FamilyInvitationInviter
    let expiresAt: String
    let createdAt: String
}

struct FamilyInvitationResponse: Decodable, Sendable {
    let accepted: Bool
    let familyPublicId: String?
}

struct FamilyInviteResult: Decodable, Sendable {
    let publicId: String
    let expiresAt: String
    let duplicate: Bool
}

struct FamilyWirdMutation: Decodable, Sendable {
    let publicId: String
    let title: String
    let body: String
    let dateKey: String
}

struct FamilyWirdCompletion: Decodable, Sendable {
    let completed: Bool
    let duplicate: Bool
    let completionCount: Int
}

struct FamilyReminderResult: Decodable, Sendable {
    let reminderEnabled: Bool
    let reminderTime: String?
}

enum DuaCategory: String, Codable, CaseIterable, Identifiable, Sendable {
    case general = "GENERAL"
    case health = "HEALTH"
    case relief = "RELIEF"
    case family = "FAMILY"
    case guidance = "GUIDANCE"
    case provision = "PROVISION"
    case other = "OTHER"

    var id: String { rawValue }

    var title: String {
        switch self {
        case .general: "دعاء عام"
        case .health: "الصحة والعافية"
        case .relief: "الفرج والتيسير"
        case .family: "الأسرة"
        case .guidance: "الهداية والثبات"
        case .provision: "الرزق"
        case .other: "أمر آخر"
        }
    }
}

enum DuaVisibility: String, Codable, CaseIterable, Identifiable, Sendable {
    case members = "MEMBERS"
    case privateOnly = "PRIVATE"

    var id: String { rawValue }
    var title: String { self == .members ? "لأعضاء السعد" : "خاص بي" }
}

struct DuaAuthor: Decodable, Sendable {
    let displayName: String
    let anonymous: Bool
}

struct DuaRequest: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let ownedByViewer: Bool
    let category: DuaCategory
    let visibility: DuaVisibility
    let body: String
    let isAnonymous: Bool
    let status: String
    let author: DuaAuthor
    let prayed: Bool
    let saved: Bool
    let prayerCount: Int
    let answeredAt: String?
    let closedAt: String?
    let createdAt: String
    let updatedAt: String
}

struct DuaPrayerResult: Decodable, Sendable {
    let prayed: Bool
    let duplicate: Bool
    let prayerCount: Int
}

struct MemorialDeleteResult: Decodable, Sendable {
    let deleted: Bool
}

struct MemorialProfile: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let ownedByViewer: Bool
    let fullName: String
    let deathDate: String?
    let relationship: String?
    let city: String?
    let biography: String?
    let photoPublicId: String?
    let status: String
    let fatihaRead: Bool
    let fatihaCount: Int
    let createdAt: String
    let updatedAt: String
}

struct MemorialFatihaResult: Decodable, Sendable {
    let read: Bool
    let duplicate: Bool
    let fatihaCount: Int
}

struct MediaUploadRecord: Decodable, Sendable {
    let publicId: String
    let visibility: String
    let status: String
    let originalName: String
    let mimeType: String
    let sizeBytes: String
    let uploadedAt: String
}
