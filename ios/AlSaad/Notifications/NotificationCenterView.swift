import SwiftUI

@MainActor
struct NotificationCenterView: View {
    @StateObject private var store = NotificationCenterStore()
    @State private var destination: NotificationDestination?

    var body: some View {
        List {
            statusSection
            notificationContent
            loadingSection
        }
        .navigationTitle("إشعارات السعد")
        .toolbar { toolbarContent }
        .task { await store.load() }
        .refreshable { await store.load() }
        .navigationDestination(item: $destination) { value in
            destinationView(value)
        }
    }

    @ViewBuilder
    private var statusSection: some View {
        if !store.message.isEmpty {
            Section {
                Text(store.message)
                    .font(.footnote)
                    .foregroundStyle(Color.secondary)
            }
        }
    }

    @ViewBuilder
    private var notificationContent: some View {
        if store.notifications.isEmpty && !store.loading {
            ContentUnavailableView(
                "لا توجد إشعارات",
                systemImage: "bell.slash",
                description: Text("ستظهر تنبيهات السعد هنا عند وصولها إلى حسابك.")
            )
        } else {
            ForEach(store.notifications) { item in
                NotificationRowView(
                    item: item,
                    onOpen: { Task { await open(item) } },
                    onRead: { Task { await store.markRead(item) } },
                    onArchive: { Task { await store.archive(item) } }
                )
            }
        }
    }

    @ViewBuilder
    private var loadingSection: some View {
        if store.loading {
            HStack {
                Spacer()
                ProgressView()
                Spacer()
            }
        }
    }

    @ToolbarContentBuilder
    private var toolbarContent: some ToolbarContent {
        ToolbarItem(placement: .topBarTrailing) {
            if store.unreadCount > 0 {
                Button("قراءة الكل") {
                    Task { await store.markAllRead() }
                }
            }
        }
    }

    private func open(_ item: SaadNotification) async {
        await store.markRead(item)
        destination = NotificationDestination.parse(item.actionUrl)
    }

    @ViewBuilder
    private func destinationView(_ value: NotificationDestination) -> some View {
        switch value {
        case .member(let publicId):
            MemberProfileView(publicId: publicId)
        case .group(let publicId):
            GroupDetailView(groupPublicId: publicId)
        case .groups:
            GroupsView()
        case .moderation:
            ModerationHistoryView()
        case .messages:
            MessagesInboxView()
        case .mihrab:
            MihrabView()
        }
    }
}

private struct NotificationRowView: View {
    let item: SaadNotification
    let onOpen: () -> Void
    let onRead: () -> Void
    let onArchive: () -> Void

    var body: some View {
        Button(action: onOpen) {
            rowContent
        }
        .buttonStyle(.plain)
        .swipeActions(edge: .leading, allowsFullSwipe: true) {
            readAction
        }
        .swipeActions(edge: .trailing, allowsFullSwipe: false) {
            archiveAction
        }
    }

    private var rowContent: some View {
        HStack(alignment: .top, spacing: 12) {
            notificationIcon
            notificationText
            Spacer(minLength: 0)
            unreadIndicator
        }
        .padding(.vertical, 4)
    }

    private var notificationIcon: some View {
        Image(systemName: item.isRead ? "bell" : "bell.badge.fill")
            .foregroundStyle(item.isRead ? Color.secondary : Color.accentColor)
            .frame(width: 28)
    }

    private var notificationText: some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(item.title)
                .font(item.isRead ? Font.body : Font.headline)
                .foregroundStyle(Color.primary)
            Text(item.body)
                .font(.subheadline)
                .foregroundStyle(Color.secondary)
                .lineLimit(4)
            Text(Self.dateLabel(item.createdAt))
                .font(.caption2)
                .foregroundStyle(Color.secondary.opacity(0.75))
        }
    }

    @ViewBuilder
    private var unreadIndicator: some View {
        if !item.isRead {
            Circle()
                .fill(Color.accentColor)
                .frame(width: 8, height: 8)
                .padding(.top, 6)
        }
    }

    @ViewBuilder
    private var readAction: some View {
        if !item.isRead {
            Button("قراءة", action: onRead)
                .tint(Color.blue)
        }
    }

    private var archiveAction: some View {
        Button("أرشفة", role: .destructive, action: onArchive)
    }

    private static func dateLabel(_ value: String) -> String {
        guard let date = parseAlSaadISO8601(value) else { return "" }
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "ar_IQ")
        formatter.dateStyle = .medium
        formatter.timeStyle = .short
        return formatter.string(from: date)
    }
}
