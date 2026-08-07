import SwiftUI

@MainActor
struct NotificationCenterView: View {
    @StateObject private var store = NotificationCenterStore()

    var body: some View {
        List {
            if !store.message.isEmpty {
                Section {
                    Text(store.message)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }

            if store.notifications.isEmpty && !store.loading {
                ContentUnavailableView(
                    "لا توجد إشعارات",
                    systemImage: "bell.slash",
                    description: Text("ستظهر تنبيهات السعد هنا عند وصولها إلى حسابك.")
                )
            } else {
                ForEach(store.notifications) { item in
                    Button {
                        Task { await store.markRead(item) }
                    } label: {
                        HStack(alignment: .top, spacing: 12) {
                            Image(systemName: item.isRead ? "bell" : "bell.badge.fill")
                                .foregroundStyle(item.isRead ? .secondary : .tint)
                                .frame(width: 28)

                            VStack(alignment: .leading, spacing: 5) {
                                Text(item.title)
                                    .font(item.isRead ? .body : .headline)
                                    .foregroundStyle(.primary)
                                Text(item.body)
                                    .font(.subheadline)
                                    .foregroundStyle(.secondary)
                                    .lineLimit(4)
                                Text(Self.dateLabel(item.createdAt))
                                    .font(.caption2)
                                    .foregroundStyle(.tertiary)
                            }
                            Spacer(minLength: 0)
                            if !item.isRead {
                                Circle()
                                    .fill(Color.accentColor)
                                    .frame(width: 8, height: 8)
                                    .padding(.top, 6)
                            }
                        }
                        .padding(.vertical, 4)
                    }
                    .buttonStyle(.plain)
                    .swipeActions(edge: .leading, allowsFullSwipe: true) {
                        if !item.isRead {
                            Button("قراءة") {
                                Task { await store.markRead(item) }
                            }
                            .tint(.blue)
                        }
                    }
                    .swipeActions(edge: .trailing, allowsFullSwipe: false) {
                        Button("أرشفة", role: .destructive) {
                            Task { await store.archive(item) }
                        }
                    }
                }
            }

            if store.loading {
                HStack {
                    Spacer()
                    ProgressView()
                    Spacer()
                }
            }
        }
        .navigationTitle("إشعارات السعد")
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                if store.unreadCount > 0 {
                    Button("قراءة الكل") {
                        Task { await store.markAllRead() }
                    }
                }
            }
        }
        .task { await store.load() }
        .refreshable { await store.load() }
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
