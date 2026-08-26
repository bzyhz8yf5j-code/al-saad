import Foundation

enum NotificationDestination: Hashable, Identifiable, Sendable {
    case member(String)
    case group(String)
    case groups
    case moderation
    case messages
    case mihrab

    var id: String {
        switch self {
        case .member(let value): return "member:\(value)"
        case .group(let value): return "group:\(value)"
        case .groups: return "groups"
        case .moderation: return "moderation"
        case .messages: return "messages"
        case .mihrab: return "mihrab"
        }
    }

    static func parse(_ rawValue: String?) -> NotificationDestination? {
        guard let rawValue else { return nil }
        let trimmed = rawValue.trimmingCharacters(in: .whitespacesAndNewlines)
        guard trimmed.hasPrefix("/"), !trimmed.hasPrefix("//"), !trimmed.contains("\\") else {
            return nil
        }

        let rawPath = trimmed
            .split(separator: "?", maxSplits: 1)
            .first
            .map(String.init) ?? ""
        let path = rawPath.removingPercentEncoding ?? rawPath
        guard !path.contains("..") else { return nil }

        let parts = path.split(separator: "/", omittingEmptySubsequences: true).map(String.init)
        if parts.count == 2 {
            let publicId = parts[1]
            if parts[0] == "members", safeId(publicId, prefix: "usr_") {
                return .member(publicId)
            }
            if parts[0] == "groups", safeId(publicId, prefix: "grp_") {
                return .group(publicId)
            }
        }

        switch parts {
        case ["groups"], ["group-invitations"]:
            return .groups
        case ["reports"], ["reports", "me"], ["moderation"]:
            return .moderation
        case ["messages"], ["conversations"]:
            return .messages
        case ["mihrab"], ["prayer-times"]:
            return .mihrab
        default:
            return nil
        }
    }

    private static func safeId(_ value: String, prefix: String) -> Bool {
        guard value.hasPrefix(prefix), value.count <= 64 else { return false }
        let allowed = CharacterSet.alphanumerics.union(CharacterSet(charactersIn: "_-"))
        return value.unicodeScalars.allSatisfy { allowed.contains($0) }
    }
}
