import Foundation

enum SaadSeedCategory: String, CaseIterable, Codable, Identifiable, Sendable {
    case general = "GENERAL"
    case quran = "QURAN"
    case community = "COMMUNITY"
    case family = "FAMILY"
    case other = "OTHER"

    var id: String { rawValue }

    var title: String {
        switch self {
        case .general: "عام"
        case .quran: "القرآن"
        case .community: "المجتمع"
        case .family: "الأسرة"
        case .other: "أخرى"
        }
    }
}

enum SaadSeedStatus: String, Codable, Sendable {
    case submitted = "SUBMITTED"
    case approved = "APPROVED"
    case rejected = "REJECTED"

    var title: String {
        switch self {
        case .submitted: "قيد المراجعة"
        case .approved: "معتمدة"
        case .rejected: "لم تُعتمد"
        }
    }
}

struct SaadSeedRecord: Decodable, Identifiable, Sendable {
    let publicId: String
    let title: String
    let idea: String
    let category: SaadSeedCategory
    let status: SaadSeedStatus
    let moderatorNote: String?
    let reviewedAt: String?
    let createdAt: String
    let updatedAt: String

    var id: String { publicId }
}

struct ApprovedSaadSeed: Decodable, Identifiable, Sendable {
    let publicId: String
    let title: String
    let idea: String
    let category: SaadSeedCategory
    let contributorLabel: String
    let approvedAt: String

    var id: String { publicId }
}

struct CreateSaadSeedRequest: Encodable, Equatable, Sendable {
    let title: String
    let idea: String
    let category: SaadSeedCategory
}

enum SaadSeedValidationError: LocalizedError, Equatable {
    case titleTooShort
    case titleTooLong
    case ideaTooShort
    case ideaTooLong

    var errorDescription: String? {
        switch self {
        case .titleTooShort:
            "اكتب عنواناً واضحاً من 4 أحرف على الأقل."
        case .titleTooLong:
            "عنوان الفكرة يجب ألا يتجاوز 120 حرفاً."
        case .ideaTooShort:
            "اكتب تفاصيل الفكرة في 12 حرفاً على الأقل."
        case .ideaTooLong:
            "تفاصيل الفكرة يجب ألا تتجاوز 1000 حرف."
        }
    }
}

struct SaadSeedDraft: Equatable, Sendable {
    var title = ""
    var idea = ""
    var category: SaadSeedCategory = .general

    func validatedRequest() throws -> CreateSaadSeedRequest {
        let cleanTitle = normalizedSingleLine(title)
        let cleanIdea = idea
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: #"\s+"#, with: " ", options: .regularExpression)

        guard cleanTitle.count >= 4 else { throw SaadSeedValidationError.titleTooShort }
        guard cleanTitle.count <= 120 else { throw SaadSeedValidationError.titleTooLong }
        guard cleanIdea.count >= 12 else { throw SaadSeedValidationError.ideaTooShort }
        guard cleanIdea.count <= 1000 else { throw SaadSeedValidationError.ideaTooLong }

        return CreateSaadSeedRequest(
            title: cleanTitle,
            idea: cleanIdea,
            category: category
        )
    }

    private func normalizedSingleLine(_ value: String) -> String {
        value
            .split(whereSeparator: { $0.isWhitespace })
            .joined(separator: " ")
    }
}
