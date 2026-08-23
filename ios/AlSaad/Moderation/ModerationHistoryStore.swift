import Combine
import Foundation

@MainActor
final class ModerationHistoryStore: ObservableObject {
    @Published private(set) var reports: [OwnAbuseReport] = []
    @Published private(set) var decisions: [MemberModerationDecision] = []
    @Published private(set) var appeals: [MemberModerationAppeal] = []
    @Published private(set) var loading = false
    @Published private(set) var workingId: String?
    @Published var message = ""

    private let api: APIClient

    init(api: APIClient = .shared) {
        self.api = api
    }

    func load() async {
        loading = true
        message = ""
        defer { loading = false }
        do {
            // Keep these authenticated reads sequential. Refresh tokens are rotated
            // server-side, so concurrent 401 retries must not start independent
            // refresh attempts from this screen.
            let reportValues = try await api.ownReports()
            let decisionValues = try await api.ownModerationDecisions()
            let appealValues = try await api.ownModerationAppeals()

            reports = reportValues
            decisions = decisionValues
            appeals = appealValues
        } catch {
            message = error.localizedDescription
        }
    }

    func submitAppeal(reportPublicId: String, reason: String) async -> Bool {
        let clean = reason.trimmingCharacters(in: .whitespacesAndNewlines)
        guard clean.count >= 10 else {
            message = "سبب الاعتراض يجب أن يحتوي على 10 أحرف على الأقل."
            return false
        }
        guard clean.count <= 2_000 else {
            message = "سبب الاعتراض يجب ألا يتجاوز 2000 حرف."
            return false
        }

        workingId = reportPublicId
        message = ""
        defer { workingId = nil }
        do {
            _ = try await api.createModerationAppeal(
                reportPublicId: reportPublicId,
                reason: clean
            )
            await load()
            message = "تم إرسال الاعتراض للمراجعة."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    func withdraw(_ appeal: MemberModerationAppeal) async {
        guard appeal.status == "OPEN" else { return }
        workingId = appeal.publicId
        message = ""
        defer { workingId = nil }
        do {
            _ = try await api.withdrawModerationAppeal(publicId: appeal.publicId)
            await load()
            message = "تم سحب الاعتراض."
        } catch {
            message = error.localizedDescription
        }
    }
}
