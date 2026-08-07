import Combine
import Foundation

@MainActor
final class NotificationCenterStore: ObservableObject {
    @Published private(set) var notifications: [SaadNotification] = []
    @Published private(set) var unreadCount = 0
    @Published var loading = false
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
            async let items = api.notifications()
            async let count = api.notificationUnreadCount()
            let (loaded, unread) = try await (items, count)
            notifications = loaded
            unreadCount = unread.count
        } catch {
            message = error.localizedDescription
        }
    }

    func markRead(_ item: SaadNotification) async {
        guard !item.isRead else { return }
        do {
            try await api.markNotificationRead(id: item.id)
            await load()
        } catch {
            message = error.localizedDescription
        }
    }

    func markAllRead() async {
        do {
            try await api.markAllNotificationsRead()
            await load()
        } catch {
            message = error.localizedDescription
        }
    }

    func archive(_ item: SaadNotification) async {
        do {
            try await api.archiveNotification(id: item.id)
            notifications.removeAll { $0.id == item.id }
            if !item.isRead { unreadCount = max(0, unreadCount - 1) }
        } catch {
            message = error.localizedDescription
        }
    }
}
