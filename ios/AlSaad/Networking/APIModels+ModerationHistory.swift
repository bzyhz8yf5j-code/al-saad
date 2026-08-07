import Foundation

struct ModerationTargetSummary: Decodable, Sendable {
    let publicId: String
    let name: String?
}

struct OwnAbuseReport: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let targetType: String
    let target: ModerationTargetSummary?
    let reason: String
    let details: String?
    let status: String
    let priority: String
    let resolutionAction: String?
    let resolvedAt: String?
    let createdAt: String
}

struct ModerationDecisionAppealSummary: Decodable, Sendable {
    let publicId: String
    let status: String
}

struct MemberModerationDecision: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let targetType: String
    let target: ModerationTargetSummary?
    let reason: String
    let status: String
    let resolutionAction: String?
    let resolvedAt: String?
    let overturnedAt: String?
    let appeal: ModerationDecisionAppealSummary?
    let appealDeadline: String?
    let appealEligible: Bool
}

struct ModerationAppealReportSummary: Decodable, Sendable {
    let publicId: String
    let targetType: String
    let reason: String
    let resolutionAction: String?
    let resolvedAt: String?
    let overturnedAt: String?
}

struct MemberModerationAppeal: Decodable, Identifiable, Sendable {
    var id: String { publicId }
    let publicId: String
    let status: String
    let reason: String
    let submittedAt: String
    let reviewStartedAt: String?
    let resolvedAt: String?
    let outcomeNote: String?
    let report: ModerationAppealReportSummary
}

struct WithdrawAppealResult: Decodable, Sendable {
    let withdrawn: Bool
    let publicId: String
}
