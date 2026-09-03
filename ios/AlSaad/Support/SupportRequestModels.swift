import Foundation

enum SupportRequestTopic: String, CaseIterable, Codable, Identifiable, Sendable {
    case account = "ACCOUNT"
    case messaging = "MESSAGING"
    case privacy = "PRIVACY"
    case location = "LOCATION"
    case performance = "PERFORMANCE"
    case content = "CONTENT"
    case other = "OTHER"

    var id: String { rawValue }

    var title: String {
        switch self {
        case .account: "الحساب وتسجيل الدخول"
        case .messaging: "الرسائل والتواصل"
        case .privacy: "الخصوصية والأمان"
        case .location: "الموقع والقبلة والمساجد"
        case .performance: "البطء أو مشكلة تقنية"
        case .content: "محتوى أو تواصل غير مناسب"
        case .other: "شيء آخر"
        }
    }

    var icon: String {
        switch self {
        case .account: "person.crop.circle"
        case .messaging: "bubble.left.and.bubble.right"
        case .privacy: "lock.shield"
        case .location: "location"
        case .performance: "gauge.with.dots.needle.50percent"
        case .content: "exclamationmark.shield"
        case .other: "questionmark.circle"
        }
    }
}

enum SupportRequestStatus: String, Codable, Sendable {
    case submitted = "SUBMITTED"
    case resolved = "APPROVED"
    case closed = "REJECTED"

    var title: String {
        switch self {
        case .submitted: "قيد المراجعة"
        case .resolved: "تمت المعالجة"
        case .closed: "أُغلق الطلب"
        }
    }
}

struct SupportRequestRecord: Decodable, Identifiable, Sendable {
    let publicId: String
    let topic: SupportRequestTopic
    let subject: String
    let details: String
    let status: SupportRequestStatus
    let response: String?
    let createdAt: String
    let updatedAt: String

    var id: String { publicId }
}

struct CreateSupportRequestPayload: Encodable, Equatable, Sendable {
    let topic: SupportRequestTopic
    let subject: String
    let details: String
}

enum SupportRequestValidationError: LocalizedError, Equatable {
    case subjectTooShort
    case subjectTooLong
    case detailsTooShort
    case detailsTooLong

    var errorDescription: String? {
        switch self {
        case .subjectTooShort:
            "اكتب عنواناً واضحاً من 4 أحرف على الأقل."
        case .subjectTooLong:
            "عنوان الطلب يجب ألا يتجاوز 120 حرفاً."
        case .detailsTooShort:
            "اكتب تفاصيل المشكلة في 12 حرفاً على الأقل."
        case .detailsTooLong:
            "تفاصيل المشكلة يجب ألا تتجاوز 1000 حرف."
        }
    }
}

struct SupportRequestDraft: Equatable, Sendable {
    var topic: SupportRequestTopic = .account
    var subject = ""
    var details = ""

    func validatedPayload() throws -> CreateSupportRequestPayload {
        let cleanSubject = subject
            .split(whereSeparator: { $0.isWhitespace })
            .joined(separator: " ")
        let cleanDetails = details
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: #"\s+"#, with: " ", options: .regularExpression)

        guard cleanSubject.count >= 4 else { throw SupportRequestValidationError.subjectTooShort }
        guard cleanSubject.count <= 120 else { throw SupportRequestValidationError.subjectTooLong }
        guard cleanDetails.count >= 12 else { throw SupportRequestValidationError.detailsTooShort }
        guard cleanDetails.count <= 1000 else { throw SupportRequestValidationError.detailsTooLong }

        return CreateSupportRequestPayload(
            topic: topic,
            subject: cleanSubject,
            details: cleanDetails
        )
    }
}
