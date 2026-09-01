import Combine
import Foundation

@MainActor
final class SaadImpactStore: ObservableObject {
    @Published private(set) var payload: SaadImpactPayload?
    @Published private(set) var loading = false
    @Published var message = ""

    private let api: APIClient

    init(api: APIClient = .shared) {
        self.api = api
    }

    func load() async {
        guard !loading else { return }
        loading = true
        message = ""
        defer { loading = false }

        do {
            payload = try await api.saadImpactCard()
        } catch {
            message = error.localizedDescription
        }
    }
}
