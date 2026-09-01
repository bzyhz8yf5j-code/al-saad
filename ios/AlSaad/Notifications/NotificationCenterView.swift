import SwiftUI

@MainActor
struct NotificationCenterView: View {
    @Environment(\.colorScheme) private var colorScheme
    @StateObject private var store = NotificationCenterStore()
    @State private var destination: NotificationDestination?

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            ScrollView(showsIndicators: false) {
                LazyVStack(spacing: 13) {
                    notificationHero

                    if !store.message.isEmpty {
                        statusBanner
                    }

                    if store.loading && store.notifications.isEmpty {
                        loadingCard
                    } else if store.notifications.isEmpty {
                        emptyState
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
                .padding(.horizontal, 14)
                .padding(.top, 12)
                .padding(.bottom, 28)
            }
            .refreshable { await store.load() }
        }
        .navigationTitle("إشعارات السعد")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { toolbarContent }
        .task { await store.load() }
        .navigationDestination(item: $destination) { value in
            destinationView(value)
        }
    }

    private var notificationHero: some View {
        HStack(alignment: .center, spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                Text("نور يصل إليك")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                Text("مركز إشعارات السعد")
                    .font(.title2.bold())
                    .foregroundStyle(.white)
                Text("التذكيرات والتنبيهات والدعوات المهمة في مساحة هادئة واحدة.")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.73))
                    .lineSpacing(3)

                HStack(spacing: 6) {
                    Text(String(store.unreadCount))
                        .font(.caption.bold())
                        .foregroundStyle(AlSaadBrand.gold)
                    Text("بانتظار القراءة")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(.white.opacity(0.7))
                }
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .background(.white.opacity(0.065), in: Capsule())
            }

            Spacer(minLength: 8)

            Image(systemName: store.unreadCount > 0 ? "bell.badge.fill" : "bell.fill")
                .font(.title2.weight(.semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 62, height: 62)
                .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 20, style: .continuous))
                .overlay {
                    RoundedRectangle(cornerRadius: 20, style: .continuous)
                        .stroke(AlSaadBrand.gold.opacity(0.25), lineWidth: 1)
                }
        }
        .alSaadHero()
    }

    private var statusBanner: some View {
        HStack(spacing: 9) {
            Image(systemName: "info.circle.fill")
                .foregroundStyle(AlSaadBrand.gold)
            Text(store.message)
                .font(.footnote.weight(.medium))
                .foregroundStyle(.secondary)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .alSaadCard()
    }

    private var loadingCard: some View {
        HStack(spacing: 10) {
            ProgressView()
                .tint(AlSaadBrand.gold)
            Text("جارٍ تحميل الإشعارات…")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .alSaadCard()
    }

    private var emptyState: some View {
        VStack(spacing: 13) {
            Image(systemName: "bell.slash.fill")
                .font(.system(size: 32, weight: .semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 68, height: 68)
                .background(
                    LinearGradient(
                        colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    ),
                    in: RoundedRectangle(cornerRadius: 22, style: .continuous)
                )
            Text("كل شيء هادئ الآن")
                .font(.headline)
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
            Text("ستظهر تنبيهات السعد هنا عند وصولها إلى حسابك.")
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .alSaadCard()
    }

    @ToolbarContentBuilder
    private var toolbarContent: some ToolbarContent {
        ToolbarItem(placement: .topBarTrailing) {
            if store.unreadCount > 0 {
                Button("قراءة الكل") {
                    Task { await store.markAllRead() }
                }
                .font(.subheadline.weight(.semibold))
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
    @Environment(\.colorScheme) private var colorScheme
    let item: SaadNotification
    let onOpen: () -> Void
    let onRead: () -> Void
    let onArchive: () -> Void

    var body: some View {
        Button(action: onOpen) {
            HStack(alignment: .top, spacing: 12) {
                notificationIcon
                notificationText
                Spacer(minLength: 4)
                VStack(spacing: 9) {
                    if !item.isRead {
                        Circle()
                            .fill(AlSaadBrand.gold)
                            .frame(width: 9, height: 9)
                    }
                    Image(systemName: "chevron.left")
                        .font(.caption2.bold())
                        .foregroundStyle(AlSaadBrand.gold.opacity(0.72))
                }
                .padding(.top, 5)
            }
            .contentShape(Rectangle())
            .alSaadCard()
        }
        .buttonStyle(.plain)
        .contextMenu {
            if !item.isRead {
                Button(action: onRead) {
                    Label("تعليم كمقروء", systemImage: "checkmark.circle")
                }
            }
            Button(role: .destructive, action: onArchive) {
                Label("أرشفة", systemImage: "archivebox")
            }
        }
    }

    private var notificationIcon: some View {
        Image(systemName: item.isRead ? "bell" : "bell.badge.fill")
            .font(.headline.weight(.semibold))
            .foregroundStyle(item.isRead ? Color.secondary : AlSaadBrand.gold)
            .frame(width: 44, height: 44)
            .background(
                item.isRead
                    ? AnyShapeStyle(Color.secondary.opacity(0.08))
                    : AnyShapeStyle(
                        LinearGradient(
                            colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    ),
                in: RoundedRectangle(cornerRadius: 14, style: .continuous)
            )
            .overlay {
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .stroke(AlSaadBrand.gold.opacity(item.isRead ? 0.1 : 0.25), lineWidth: 1)
            }
    }

    private var notificationText: some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(item.title)
                .font(item.isRead ? .body.weight(.semibold) : .headline)
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
            Text(item.body)
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .lineLimit(4)
            Text(Self.dateLabel(item.createdAt))
                .font(.caption2.weight(.medium))
                .foregroundStyle(.secondary.opacity(0.78))
        }
        .frame(maxWidth: .infinity, alignment: .leading)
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
