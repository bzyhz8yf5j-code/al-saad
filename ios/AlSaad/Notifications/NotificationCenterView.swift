import SwiftUI

@MainActor
struct NotificationCenterView: View {
    @Environment(\.colorScheme) private var colorScheme
    @StateObject private var store = NotificationCenterStore()
    @State private var destination: NotificationDestination?
    @State private var showUnreadOnly = false

    private var visibleNotifications: [SaadNotification] {
        showUnreadOnly ? store.notifications.filter { !$0.isRead } : store.notifications
    }

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            ScrollView(showsIndicators: false) {
                LazyVStack(spacing: 12) {
                    hero
                    filterCard

                    if !store.message.isEmpty {
                        statusCard
                    }

                    if store.loading && store.notifications.isEmpty {
                        loadingCard
                    } else if visibleNotifications.isEmpty {
                        emptyCard
                    } else {
                        ForEach(visibleNotifications) { item in
                            NotificationCardView(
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

    private var hero: some View {
        HStack(alignment: .center, spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                Text("نبض السعد")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                Text("كل ما يحتاج انتباهك")
                    .font(.title3.bold())
                    .foregroundStyle(.white)
                Text("تنبيهات المجتمع والمجالس والحساب في مكان واحد هادئ.")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.72))
                    .lineSpacing(3)
            }

            Spacer(minLength: 10)

            VStack(spacing: 4) {
                Image(systemName: store.unreadCount > 0 ? "bell.badge.fill" : "bell.fill")
                    .font(.title2.weight(.semibold))
                    .foregroundStyle(AlSaadBrand.gold)
                Text(String(store.unreadCount))
                    .font(.headline.bold())
                    .foregroundStyle(.white)
                Text("غير مقروء")
                    .font(.caption2)
                    .foregroundStyle(.white.opacity(0.65))
            }
            .frame(width: 78, height: 82)
            .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 20, style: .continuous))
            .overlay {
                RoundedRectangle(cornerRadius: 20, style: .continuous)
                    .stroke(AlSaadBrand.gold.opacity(0.24), lineWidth: 1)
            }
        }
        .alSaadHero()
    }

    private var filterCard: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Label("عرض الإشعارات", systemImage: "line.3.horizontal.decrease.circle")
                    .font(.headline)
                    .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                Spacer()
                Text("\(store.notifications.count) بالمركز")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
            }

            Picker("فلتر الإشعارات", selection: $showUnreadOnly) {
                Text("الكل").tag(false)
                Text("غير المقروءة").tag(true)
            }
            .pickerStyle(.segmented)
        }
        .alSaadCard()
    }

    private var statusCard: some View {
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
            Text("جارٍ تحميل إشعارات السعد…")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .alSaadCard()
    }

    private var emptyCard: some View {
        VStack(spacing: 11) {
            Image(systemName: showUnreadOnly ? "checkmark.circle.fill" : "bell.slash.fill")
                .font(.system(size: 38))
                .foregroundStyle(AlSaadBrand.gold)
            Text(showUnreadOnly ? "كل إشعاراتك مقروءة" : "لا توجد إشعارات الآن")
                .font(.headline)
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
            Text("ستظهر تنبيهات السعد هنا عندما يصل شيء يحتاج انتباهك.")
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .alSaadCard()
    }

    @ToolbarContentBuilder
    private var toolbarContent: some ToolbarContent {
        ToolbarItemGroup(placement: .topBarTrailing) {
            Button {
                Task { await store.load() }
            } label: {
                Image(systemName: "arrow.clockwise")
            }
            .disabled(store.loading)
            .accessibilityLabel("تحديث الإشعارات")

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

private struct NotificationCardView: View {
    @Environment(\.colorScheme) private var colorScheme
    let item: SaadNotification
    let onOpen: () -> Void
    let onRead: () -> Void
    let onArchive: () -> Void

    var body: some View {
        VStack(spacing: 12) {
            Button(action: onOpen) {
                HStack(alignment: .top, spacing: 12) {
                    Image(systemName: item.isRead ? "bell" : "bell.badge.fill")
                        .font(.headline.weight(.semibold))
                        .foregroundStyle(AlSaadBrand.gold)
                        .frame(width: 44, height: 44)
                        .background(
                            LinearGradient(
                                colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            ),
                            in: RoundedRectangle(cornerRadius: 14, style: .continuous)
                        )

                    VStack(alignment: .leading, spacing: 5) {
                        HStack(alignment: .firstTextBaseline) {
                            Text(item.title)
                                .font(item.isRead ? .body.weight(.semibold) : .headline)
                                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                                .multilineTextAlignment(.leading)
                            Spacer(minLength: 6)
                            if !item.isRead {
                                Circle()
                                    .fill(AlSaadBrand.gold)
                                    .frame(width: 8, height: 8)
                            }
                        }

                        Text(item.body)
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                            .multilineTextAlignment(.leading)
                            .lineLimit(4)

                        Text(Self.dateLabel(item.createdAt))
                            .font(.caption2.weight(.medium))
                            .foregroundStyle(.secondary.opacity(0.8))
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .buttonStyle(.plain)

            HStack(spacing: 8) {
                if !item.isRead {
                    Button("قراءة", action: onRead)
                        .buttonStyle(.bordered)
                        .tint(AlSaadBrand.emerald)
                }
                Spacer()
                Button("أرشفة", role: .destructive, action: onArchive)
                    .buttonStyle(.bordered)
            }
            .font(.caption.weight(.semibold))
        }
        .alSaadCard()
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
