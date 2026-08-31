import Foundation

enum MemberStatusKind: String, Codable, CaseIterable, Sendable {
    case post = "POST"
    case prayer = "PRAYER"

    var title: String {
        switch self {
        case .post: "نشر"
        case .prayer: "دعاء"
        }
    }
}

enum MemberStatusMediaKind: String, Codable, Sendable {
    case image = "IMAGE"
    case video = "VIDEO"
}

struct MemberStatusItem: Decodable, Identifiable, Sendable {
    struct Author: Decodable, Sendable {
        let publicId: String
        let displayName: String
        let avatarUrl: String?
    }

    let publicId: String
    let ownedByViewer: Bool
    let kind: MemberStatusKind
    let body: String
    let mediaKind: MemberStatusMediaKind?
    let mediaUrl: String?
    let viewCount: Int?
    let author: Author
    let createdAt: String
    let expiresAt: String

    var id: String { publicId }
    var createdDate: Date? { parseAlSaadISO8601(createdAt) }
    var expiresDate: Date? { parseAlSaadISO8601(expiresAt) }
}

struct MemberStatusViewerItem: Decodable, Identifiable, Sendable {
    let publicId: String
    let displayName: String
    let avatarUrl: String?
    let viewedAt: String

    var id: String { publicId }
    var viewedDate: Date? { parseAlSaadISO8601(viewedAt) }
}

struct MemberStatusViewersResponse: Decodable, Sendable {
    let count: Int
    let viewers: [MemberStatusViewerItem]
}

struct MemberStatusGroup: Identifiable, Sendable {
    let author: MemberStatusItem.Author
    let statuses: [MemberStatusItem]

    var id: String { author.publicId }
    var containsPrayer: Bool { statuses.contains { $0.kind == .prayer } }
}
