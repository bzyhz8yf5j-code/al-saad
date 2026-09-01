import Combine
import Foundation

@MainActor
final class NearbyMosqueStore: ObservableObject {
    enum Mode: Equatable {
        case recent
        case nearby(radiusKm: Int)
    }

    @Published private(set) var mosques: [NearbyMosque] = []
    @Published private(set) var mode: Mode = .recent
    @Published private(set) var loading = false
    @Published private(set) var creating = false
    @Published private(set) var confirmingIds: Set<String> = []
    @Published var message = ""
    @Published var errorMessage = ""

    private let api: APIClient

    init(api: APIClient = .shared) {
        self.api = api
    }

    func loadRecent() async {
        guard !loading else { return }
        loading = true
        errorMessage = ""
        defer { loading = false }

        do {
            mosques = try await api.recentMosques(limit: 40)
            mode = .recent
            if mosques.isEmpty {
                message = "لا توجد مواقع مساجد منشورة بعد. يمكنك أن تكون أول من يضيف موقعاً موثوقاً."
            } else {
                message = ""
            }
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func loadNearby(coordinate: NearbyCoordinate, radiusKm: Int) async {
        guard !loading else { return }
        loading = true
        errorMessage = ""
        message = ""
        defer { loading = false }

        do {
            mosques = try await api.nearbyMosques(
                coordinate: coordinate,
                radiusKm: radiusKm,
                limit: 50
            )
            mode = .nearby(radiusKm: radiusKm)
            if mosques.isEmpty {
                message = "لم نجد مسجداً ضمن هذا النطاق حتى الآن. جرّب نطاقاً أوسع أو أضف مسجداً تعرفه."
            }
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func create(_ request: CreateNearbyMosqueRequest) async -> Bool {
        guard !creating else { return false }
        creating = true
        errorMessage = ""
        defer { creating = false }

        do {
            let created = try await api.createMosque(request)
            mosques.removeAll { $0.publicId == created.publicId }
            mosques.insert(created, at: 0)
            mode = .recent
            message = "تمت إضافة المسجد. يزداد توثيق الموقع مع تأكيد أعضاء آخرين."
            return true
        } catch {
            errorMessage = Self.friendlyMessage(for: error)
            return false
        }
    }

    func confirm(_ mosque: NearbyMosque) async {
        guard
            !mosque.ownedByViewer,
            !mosque.confirmedByViewer,
            !confirmingIds.contains(mosque.publicId)
        else { return }

        confirmingIds.insert(mosque.publicId)
        errorMessage = ""
        defer { confirmingIds.remove(mosque.publicId) }

        do {
            let confirmation = try await api.confirmMosque(publicId: mosque.publicId)
            if let index = mosques.firstIndex(where: { $0.publicId == mosque.publicId }) {
                mosques[index] = mosques[index].applying(confirmation)
            }
            message = confirmation.communityVerified
                ? "شكراً لك. أصبح موقع المسجد موثقاً مجتمعياً."
                : "تم تسجيل تأكيدك للموقع."
        } catch {
            errorMessage = Self.friendlyMessage(for: error)
        }
    }

    private static func friendlyMessage(for error: Error) -> String {
        let message = error.localizedDescription
        let lowered = message.lowercased()

        if lowered.contains("mosque_location_near_duplicate") || message.contains("قريب جداً") {
            return "يوجد مسجد مسجل قريب جداً من هذا الموقع. راجع النتائج قبل إضافة موقع جديد."
        }
        if lowered.contains("mosque_location_daily_limit") || message.contains("الحد اليومي") {
            return "وصلت إلى الحد اليومي لإضافة مواقع المساجد. يمكنك المتابعة غداً."
        }
        return message
    }
}
