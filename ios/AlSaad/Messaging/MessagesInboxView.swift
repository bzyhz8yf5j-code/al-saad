import SwiftUI

@MainActor
struct MessagesInboxView: View {
    @Environment(\.colorScheme) private var colorScheme
    @StateObject private var store = MessagingStore()

    private var unreadTotal: Int {
        store.conversations.reduce(0) { $0 + ($1.unreadCount ?? 0) }
    }

    var body: some View {
        NavigationStack {
            ZStack {
                AlSaadScreenBackground()

                ScrollView(showsIndicators: false) {
                    LazyVStack(spacing: 13) {
                        inboxHero

                        if !store.message.isEmpty && !store.conversations.isEmpty {
                            statusBanner
                        }

                        if store.loading && store.conversations.isEmpty {
                            loadingCard
                        } else if store.conversations.isEmpty {
                            emptyState
                        } else {
                            ForEach(store.conversations) { conversation in
                                NavigationLink {
                                    ChatView(conversation: conversation)
                                } label: {
                                    conversationCard(conversation)
                                }
                                .buttonStyle(.plain)
                            }
                        }
                    }
                    .padding(.horizontal, 14)
                    .padding(.top, 12)
                    .padding(.bottom, 28)
                }
                .refreshable { await store.load() }
            }
            .navigationTitle("الرسائل")
            .navigationBarTitleDisplayMode(.inline)
            .task { await store.load() }
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button {
                        Task { await store.load() }
                    } label: {
                        Image(systemName: "arrow.clockwise")
                    }
                    .disabled(store.loading)
                    .accessibilityLabel("تحديث الرسائل")
                }

                ToolbarItem(placement: .topBarTrailing) {
                    NavigationLink {
                        MemberDirectoryView()
                    } label: {
                        Image(systemName: "person.2.badge.plus")
                    }
                    .accessibilityLabel("البحث عن عضو")
                }
            }
        }
    }

    private var inboxHero: some View {
        HStack(alignment: .center, spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                Text("رسائل السعد")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                Text("تواصل هادئ وواضح")
                    .font(.title2.bold())
                    .foregroundStyle(.white)
                Text("محادثاتك الخاصة محفوظة في حسابك وتخضع لإعدادات الخصوصية والحظر.")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.73))
                    .lineSpacing(3)

                HStack(spacing: 8) {
                    heroMetric(value: store.conversations.count, label: "محادثة")
                    heroMetric(value: unreadTotal, label: "غير مقروءة")
                }
                .padding(.top, 4)
            }

            Spacer(minLength: 8)

            ZStack {
                RoundedRectangle(cornerRadius: 20, style: .continuous)
                    .fill(.white.opacity(0.08))
                    .frame(width: 64, height: 64)
                RoundedRectangle(cornerRadius: 20, style: .continuous)
                    .stroke(AlSaadBrand.gold.opacity(0.26), lineWidth: 1)
                    .frame(width: 64, height: 64)
                Image(systemName: unreadTotal > 0 ? "message.badge.filled.fill" : "message.fill")
                    .font(.title2.weight(.semibold))
                    .foregroundStyle(AlSaadBrand.gold)
            }
        }
        .alSaadHero()
    }

    private func heroMetric(value: Int, label: String) -> some View {
        HStack(spacing: 5) {
            Text(String(value))
                .font(.caption.bold())
                .foregroundStyle(AlSaadBrand.gold)
            Text(label)
                .font(.caption2.weight(.semibold))
                .foregroundStyle(.white.opacity(0.7))
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .background(.white.opacity(0.065), in: Capsule())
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
            Text("جارٍ تحميل محادثاتك…")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .alSaadCard()
    }

    private var emptyState: some View {
        VStack(spacing: 14) {
            Image(systemName: "message.badge")
                .font(.system(size: 34, weight: .semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 70, height: 70)
                .background(
                    LinearGradient(
                        colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    ),
                    in: RoundedRectangle(cornerRadius: 22, style: .continuous)
                )

            VStack(spacing: 5) {
                Text("لا توجد محادثات بعد")
                    .font(.headline)
                    .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                Text(store.message.isEmpty ? "ابحث عن عضو يسمح بالرسائل وابدأ الحديث من ملفه." : store.message)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }

            NavigationLink {
                MemberDirectoryView()
            } label: {
                Label("البحث عن عضو", systemImage: "person.2.fill")
            }
            .buttonStyle(AlSaadPrimaryButtonStyle())
        }
        .frame(maxWidth: .infinity)
        .alSaadCard()
    }

    private func conversationCard(_ conversation: DirectConversation) -> some View {
        HStack(spacing: 13) {
            ZStack(alignment: .bottomTrailing) {
                MemberAvatarView(publicId: conversation.participant.publicId, size: 52)
                if conversation.participant.isOnline == true {
                    Circle()
                        .fill(Color.green)
                        .frame(width: 13, height: 13)
                        .overlay(Circle().stroke(colorScheme == .dark ? AlSaadBrand.nightRaised : .white, lineWidth: 2))
                } else if (conversation.unreadCount ?? 0) > 0 {
                    Circle()
                        .fill(AlSaadBrand.gold)
                        .frame(width: 13, height: 13)
                        .overlay(Circle().stroke(colorScheme == .dark ? AlSaadBrand.nightRaised : .white, lineWidth: 2))
                }
            }

            VStack(alignment: .leading, spacing: 6) {
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Text(conversation.participant.displayName)
                        .font(.headline)
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                        .lineLimit(1)
                    Spacer(minLength: 6)
                    Text(Self.timeLabel(conversation.lastMessageAt ?? conversation.lastMessage?.createdAt))
                        .font(.caption2.weight(.medium))
                        .foregroundStyle(.secondary)
                }

                Text(previewText(conversation))
                    .font(.subheadline)
                    .foregroundStyle(conversation.relationshipBlocked == true ? AlSaadBrand.danger : .secondary)
                    .lineLimit(2)

                HStack(spacing: 7) {
                    if conversation.relationshipBlocked == true {
                        Label("التواصل متوقف", systemImage: "nosign")
                            .foregroundStyle(AlSaadBrand.danger)
                    } else if conversation.participant.isOnline == true {
                        Label("متصل الآن", systemImage: "circle.fill")
                            .foregroundStyle(AlSaadBrand.emerald)
                    } else {
                        Label("محادثة خاصة", systemImage: "lock.fill")
                            .foregroundStyle(.secondary)
                    }

                    Spacer()

                    if let unread = conversation.unreadCount, unread > 0 {
                        Text(String(unread))
                            .font(.caption2.bold())
                            .foregroundStyle(.white)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 4)
                            .background(AlSaadBrand.emerald, in: Capsule())
                    }
                }
                .font(.caption2.weight(.semibold))
            }

            Image(systemName: "chevron.left")
                .font(.caption.bold())
                .foregroundStyle(AlSaadBrand.gold.opacity(0.75))
        }
        .alSaadCard()
    }

    private func previewText(_ conversation: DirectConversation) -> String {
        if conversation.relationshipBlocked == true {
            return "التواصل متوقف بسبب إعدادات الحظر."
        }
        if conversation.lastMessage?.kind == "VOICE" {
            return "🎙️ رسالة صوتية"
        }
        if let body = conversation.lastMessage?.body, !body.isEmpty {
            return body
        }
        return "ابدأ المحادثة بكلمة طيبة"
    }

    private static func timeLabel(_ value: String?) -> String {
        guard let value, let date = parseAlSaadISO8601(value) else { return "" }
        let calendar = Calendar.current
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "ar_IQ")
        if calendar.isDateInToday(date) {
            formatter.dateStyle = .none
            formatter.timeStyle = .short
        } else {
            formatter.dateFormat = "d MMM"
        }
        return formatter.string(from: date)
    }
}
