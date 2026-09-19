import Combine
import Foundation

@MainActor
final class DuaStore: ObservableObject {
    @Published private(set) var feed: [DuaRequest] = []
    @Published private(set) var mine: [DuaRequest] = []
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
            async let feedValues = api.duaFeed()
            async let mineValues = api.myDuaRequests()
            let (loadedFeed, loadedMine) = try await (feedValues, mineValues)
            feed = loadedFeed
            mine = loadedMine
        } catch {
            message = error.localizedDescription
        }
    }

    func create(
        body: String,
        category: DuaCategory,
        visibility: DuaVisibility,
        isAnonymous: Bool
    ) async -> Bool {
        let cleanBody = body.trimmingCharacters(in: .whitespacesAndNewlines)
        guard (5...1000).contains(cleanBody.count) else {
            message = "اكتب طلباً واضحاً من خمس حروف على الأقل."
            return false
        }

        do {
            _ = try await api.createDuaRequest(
                body: cleanBody,
                category: category,
                visibility: visibility,
                isAnonymous: isAnonymous
            )
            await load()
            message = visibility == .privateOnly
                ? "تم حفظ الدعاء بشكل خاص ولا يراه سواك."
                : "تم نشر طلب الدعاء لأعضاء السعد."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    func pray(_ request: DuaRequest) async {
        guard !request.ownedByViewer, !request.prayed else { return }
        do {
            let result = try await api.prayForDua(publicId: request.publicId)
            feed = feed.map { item in
                guard item.publicId == request.publicId else { return item }
                return DuaRequest(
                    publicId: item.publicId,
                    ownedByViewer: item.ownedByViewer,
                    category: item.category,
                    visibility: item.visibility,
                    body: item.body,
                    isAnonymous: item.isAnonymous,
                    status: item.status,
                    author: item.author,
                    prayed: true,
                    saved: item.saved,
                    prayerCount: result.prayerCount,
                    answeredAt: item.answeredAt,
                    closedAt: item.closedAt,
                    createdAt: item.createdAt,
                    updatedAt: item.updatedAt
                )
            }
            message = "جعل الله دعاءك نوراً وخيراً."
        } catch {
            message = error.localizedDescription
        }
    }

    func updateStatus(_ request: DuaRequest, status: String) async {
        guard request.ownedByViewer else { return }
        do {
            _ = try await api.updateDuaStatus(publicId: request.publicId, status: status)
            await load()
            switch status {
            case "ANSWERED":
                message = "الحمد لله، تم تعليم الطلب بأنه مستجاب."
            case "CLOSED":
                message = "تم إغلاق الطلب."
            default:
                message = "أُعيد فتح الطلب للدعاء."
            }
        } catch {
            message = error.localizedDescription
        }
    }
}
