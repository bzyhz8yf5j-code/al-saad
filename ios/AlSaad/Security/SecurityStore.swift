import Combine
import Foundation

@MainActor
final class SecurityStore: ObservableObject {
    @Published private(set) var overview: SecurityOverview?
    @Published private(set) var sessions: [SecuritySession] = []
    @Published private(set) var devices: [SecurityDevice] = []
    @Published private(set) var loading = false
    @Published private(set) var workingId: String?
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
            try await reload()
        } catch {
            message = error.localizedDescription
        }
    }

    func revokeOtherSessions() async {
        guard workingId == nil else { return }
        workingId = "others"
        message = ""
        defer { workingId = nil }
        do {
            try await api.revokeOtherSessions()
            try await reload()
            message = "تم إلغاء جميع جلسات الدخول الأخرى."
        } catch {
            message = error.localizedDescription
        }
    }

    func revoke(session: SecuritySession) async {
        guard !session.isCurrent, workingId == nil else { return }
        workingId = session.id
        message = ""
        defer { workingId = nil }
        do {
            try await api.revokeSession(id: session.id)
            try await reload()
            message = "تم إلغاء الجلسة المحددة."
        } catch {
            message = error.localizedDescription
        }
    }

    func setTrusted(device: SecurityDevice, value: Bool) async {
        guard device.isActive, workingId == nil else { return }
        workingId = device.id
        message = ""
        defer { workingId = nil }
        do {
            try await api.updateDeviceTrust(id: device.id, isTrusted: value)
            try await reload()
            message = value ? "تم اعتماد الجهاز كجهاز موثوق." : "تم إلغاء الثقة عن الجهاز."
        } catch {
            message = error.localizedDescription
        }
    }

    func revoke(device: SecurityDevice) async {
        guard !device.isCurrent, device.isActive, workingId == nil else { return }
        workingId = device.id
        message = ""
        defer { workingId = nil }
        do {
            try await api.revokeDevice(id: device.id)
            try await reload()
            message = "تم إلغاء الجهاز وجلساته النشطة."
        } catch {
            message = error.localizedDescription
        }
    }

    private func reload() async throws {
        async let fetchedOverview = api.securityOverview()
        async let fetchedSessions = api.securitySessions()
        async let fetchedDevices = api.securityDevices()
        let (newOverview, newSessions, newDevices) = try await (
            fetchedOverview,
            fetchedSessions,
            fetchedDevices
        )
        overview = newOverview
        sessions = newSessions
        devices = newDevices
    }
}
