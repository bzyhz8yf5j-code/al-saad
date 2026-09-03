import Combine
import Foundation

@MainActor
final class SupportRequestStore: ObservableObject {
    @Published var draft = SupportRequestDraft()
    @Published private(set) var requests: [SupportRequestRecord] = []
    @Published private(set) var loading = false
    @Published private(set) var submitting = false
    @Published var message = ""

    private let api: APIClient

    init(api: APIClient = .shared) {
        self.api = api
    }

    func load() async {
        guard !loading else { return }
        loading = true
        defer { loading = false }

        do {
            requests = try await api.supportRequests()
        } catch {
            if requests.isEmpty {
                message = "تعذر تحميل سجل الدعم. تقدر ترسل طلباً جديداً وتحاول التحديث لاحقاً."
            }
        }
    }

    func submit() async -> Bool {
        guard !submitting else { return false }
        message = ""

        let payload: CreateSupportRequestPayload
        do {
            payload = try draft.validatedPayload()
        } catch {
            message = error.localizedDescription
            return false
        }

        submitting = true
        defer { submitting = false }

        do {
            let created = try await api.submitSupportRequest(payload)
            requests.removeAll { $0.publicId == created.publicId }
            requests.insert(created, at: 0)
            draft = SupportRequestDraft(topic: draft.topic)
            message = "وصل طلبك إلى الدعم. تقدر تتابع حالته من هنا."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }
}
