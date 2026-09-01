import Combine
import Foundation

@MainActor
final class SaadSeedStore: ObservableObject {
    @Published private(set) var mine: [SaadSeedRecord] = []
    @Published private(set) var approved: [ApprovedSaadSeed] = []
    @Published private(set) var loading = false
    @Published private(set) var submitting = false
    @Published var message = ""
    @Published var errorMessage = ""

    private let api: APIClient

    init(api: APIClient = .shared) {
        self.api = api
    }

    func load() async {
        guard !loading else { return }
        loading = true
        errorMessage = ""
        defer { loading = false }

        do {
            async let mineRequest = api.mySaadSeeds(limit: 50)
            async let approvedRequest = api.approvedSaadSeeds(limit: 24)
            let (mineResult, approvedResult) = try await (mineRequest, approvedRequest)
            mine = mineResult
            approved = approvedResult
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func submit(_ draft: SaadSeedDraft) async -> Bool {
        guard !submitting else { return false }
        submitting = true
        errorMessage = ""
        message = ""
        defer { submitting = false }

        do {
            let request = try draft.validatedRequest()
            let created = try await api.submitSaadSeed(request)
            mine.removeAll { $0.publicId == created.publicId }
            mine.insert(created, at: 0)
            message = "وصلت بذرتك إلى المراجعة. يمكنك متابعة حالتها من هذه الصفحة."
            return true
        } catch {
            errorMessage = Self.friendlyMessage(for: error)
            return false
        }
    }

    private static func friendlyMessage(for error: Error) -> String {
        if let validation = error as? SaadSeedValidationError {
            return validation.localizedDescription
        }

        let message = error.localizedDescription
        if message.contains("الحد اليومي") {
            return "وصلت إلى الحد اليومي: 3 أفكار خلال 24 ساعة."
        }
        if message.contains("مرسلة مسبق") || message.contains("مسبقاً") || message.contains("مسبقا") {
            return "هذه الفكرة أُرسلت مسبقاً خلال آخر 7 أيام."
        }
        return message
    }
}
