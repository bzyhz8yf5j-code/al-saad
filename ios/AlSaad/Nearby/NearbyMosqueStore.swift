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
    @Published private(set) var directoryUnavailable = false
    @Published var message = ""
    @Published var errorMessage = ""

    private let api: APIClient
    private var saadMosques: [NearbyMosque] = []
    private var directoryMosques: [NearbyMosque] = []
    private let baghdad = NearbyCoordinate(latitude: 33.315241, longitude: 44.366067)

    init(api: APIClient = .shared) {
        self.api = api
    }

    func loadRecent() async {
        guard !loading else { return }
        loading = true
        errorMessage = ""
        message = ""
        defer { loading = false }

        async let localRequest = api.recentMosques(limit: 40)
        async let directoryRequest = api.directoryMosques(
            coordinate: baghdad,
            radiusKm: 12,
            limit: 70
        )
        var localError: Error?
        var directoryError: Error?

        do {
            saadMosques = try await localRequest
        } catch {
            localError = error
        }
        do {
            let response = try await directoryRequest
            directoryMosques = response.items
            directoryUnavailable = response.unavailable
        } catch {
            directoryError = error
            directoryUnavailable = true
        }

        mode = .recent
        rebuildMosques()
        if localError != nil && directoryError != nil {
            errorMessage = localError?.localizedDescription ?? "تعذر تحميل خريطة المساجد"
        } else if mosques.isEmpty {
            message = directoryUnavailable
                ? "تعذر تحديث الدليل العام مؤقتاً. يمكنك إضافة مسجد تعرفه."
                : "لا توجد مواقع ضمن النطاق الحالي. يمكنك إضافة مسجد تعرفه."
        }
    }

    func loadNearby(coordinate: NearbyCoordinate, radiusKm: Int) async {
        guard !loading else { return }
        loading = true
        errorMessage = ""
        message = ""
        defer { loading = false }

        async let localRequest = api.nearbyMosques(
            coordinate: coordinate,
            radiusKm: radiusKm,
            limit: 80
        )
        async let directoryRequest = api.directoryMosques(
            coordinate: coordinate,
            radiusKm: min(radiusKm, 25),
            limit: 70
        )
        var localError: Error?
        var directoryError: Error?

        do {
            saadMosques = try await localRequest
        } catch {
            localError = error
        }
        do {
            let response = try await directoryRequest
            directoryMosques = response.items
            directoryUnavailable = response.unavailable
        } catch {
            directoryError = error
            directoryUnavailable = true
        }

        mode = .nearby(radiusKm: radiusKm)
        rebuildMosques()
        if localError != nil && directoryError != nil {
            errorMessage = localError?.localizedDescription ?? "تعذر تحميل المساجد القريبة"
        } else if mosques.isEmpty {
            message = "لم نجد مسجداً ضمن هذا النطاق. جرّب نطاقاً أوسع أو أضف مسجداً تعرفه."
        }
    }

    func create(_ request: CreateNearbyMosqueRequest) async -> Bool {
        guard !creating else { return false }
        creating = true
        errorMessage = ""
        defer { creating = false }

        do {
            let created = try await api.createMosque(request)
            saadMosques.removeAll { $0.publicId == created.publicId }
            saadMosques.insert(created, at: 0)
            rebuildMosques()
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
            !mosque.isDirectory,
            !mosque.ownedByViewer,
            !mosque.confirmedByViewer,
            !confirmingIds.contains(mosque.publicId)
        else { return }

        confirmingIds.insert(mosque.publicId)
        errorMessage = ""
        defer { confirmingIds.remove(mosque.publicId) }

        do {
            let confirmation = try await api.confirmMosque(publicId: mosque.publicId)
            if let index = saadMosques.firstIndex(where: { $0.publicId == mosque.publicId }) {
                saadMosques[index] = saadMosques[index].applying(confirmation)
                rebuildMosques()
            }
            message = confirmation.communityVerified
                ? "شكراً لك. أصبح موقع المسجد موثقاً مجتمعياً."
                : "تم تسجيل تأكيدك للموقع."
        } catch {
            errorMessage = Self.friendlyMessage(for: error)
        }
    }

    private func rebuildMosques() {
        let directoryWithoutDuplicates = directoryMosques.filter { directory in
            !saadMosques.contains { saad in
                let distance = distanceKm(saad.coordinate, directory.coordinate)
                return distance <= 0.025 ||
                    (distance <= 0.12 && normalizedName(saad.name) == normalizedName(directory.name))
            }
        }
        mosques = (saadMosques + directoryWithoutDuplicates).sorted { first, second in
            let firstDistance = first.distanceKm ?? .greatestFiniteMagnitude
            let secondDistance = second.distanceKm ?? .greatestFiniteMagnitude
            if firstDistance != secondDistance { return firstDistance < secondDistance }
            return first.name.localizedCompare(second.name) == .orderedAscending
        }
    }

    private func normalizedName(_ value: String) -> String {
        value
            .folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "ar"))
            .replacingOccurrences(of: "إ", with: "ا")
            .replacingOccurrences(of: "أ", with: "ا")
            .replacingOccurrences(of: "آ", with: "ا")
            .replacingOccurrences(of: "ة", with: "ه")
            .filter { $0.isLetter || $0.isNumber }
    }

    private func distanceKm(_ first: NearbyCoordinate, _ second: NearbyCoordinate) -> Double {
        let radians = { (value: Double) in value * .pi / 180 }
        let latitudeDelta = radians(second.latitude - first.latitude)
        let longitudeDelta = radians(second.longitude - first.longitude)
        let value = sin(latitudeDelta / 2) * sin(latitudeDelta / 2) +
            cos(radians(first.latitude)) * cos(radians(second.latitude)) *
            sin(longitudeDelta / 2) * sin(longitudeDelta / 2)
        return 6_371 * 2 * atan2(sqrt(value), sqrt(1 - value))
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
