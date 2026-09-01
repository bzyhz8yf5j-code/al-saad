import SwiftUI

@MainActor
struct ChatView: View {
    let conversation: DirectConversation
    @Environment(\.colorScheme) private var colorScheme
    @StateObject private var store: ChatStore
    @State private var reportTarget: ReportTarget?
    @FocusState private var composerFocused: Bool

    init(conversation: DirectConversation) {
        self.conversation = conversation
        _store = StateObject(wrappedValue: ChatStore(conversation: conversation))
    }

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            VStack(spacing: 0) {
                participantHeader

                ScrollViewReader { proxy in
                    ScrollView(showsIndicators: false) {
                        LazyVStack(spacing: 9) {
                            if store.loading && store.messages.isEmpty {
                                loadingState
                            }

                            if !store.loading && store.messages.isEmpty {
                                emptyState
                            }

                            ForEach(store.messages) { item in
                                messageRow(item)
                                    .id(item.id)
                            }
                        }
                        .padding(.horizontal, 14)
                        .padding(.vertical, 16)
                    }
                    .scrollDismissesKeyboard(.interactively)
                    .onChange(of: store.messages.count) { _, _ in
                        if let last = store.messages.last {
                            withAnimation(.easeOut(duration: 0.2)) {
                                proxy.scrollTo(last.id, anchor: .bottom)
                            }
                        }
                    }
                }

                if !store.message.isEmpty {
                    statusBanner
                }
            }
        }
        .navigationTitle(conversation.participant.displayName)
        .navigationBarTitleDisplayMode(.inline)
        .task { await store.load() }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            composerArea
        }
        .toolbar {
            ToolbarItem(placement: .topBarLeading) {
                Button {
                    Task { await store.load() }
                } label: {
                    Image(systemName: "arrow.clockwise")
                }
                .disabled(store.loading)
                .accessibilityLabel("تحديث المحادثة")
            }
        }
        .sheet(item: $reportTarget) { target in
            ReportSheet(target: target)
        }
    }

    private var participantHeader: some View {
        NavigationLink {
            MemberProfileView(publicId: conversation.participant.publicId)
        } label: {
            HStack(spacing: 12) {
                MemberAvatarView(publicId: conversation.participant.publicId, size: 46)

                VStack(alignment: .leading, spacing: 3) {
                    Text(conversation.participant.displayName)
                        .font(.headline)
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                    HStack(spacing: 5) {
                        Image(systemName: conversation.relationshipBlocked == true ? "nosign" : "lock.fill")
                        Text(conversation.relationshipBlocked == true ? "التواصل متوقف" : "محادثة خاصة")
                    }
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(conversation.relationshipBlocked == true ? AlSaadBrand.danger : .secondary)
                }

                Spacer()

                Image(systemName: "person.crop.circle")
                    .font(.title3)
                    .foregroundStyle(AlSaadBrand.gold)
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 10)
            .background(.ultraThinMaterial)
            .overlay(alignment: .bottom) {
                Rectangle()
                    .fill(AlSaadBrand.gold.opacity(0.12))
                    .frame(height: 1)
            }
        }
        .buttonStyle(.plain)
    }

    private var loadingState: some View {
        HStack(spacing: 9) {
            ProgressView()
                .tint(AlSaadBrand.gold)
            Text("جارٍ تحميل الرسائل…")
                .font(.subheadline.weight(.medium))
                .foregroundStyle(.secondary)
        }
        .padding(.vertical, 28)
    }

    private var emptyState: some View {
        VStack(spacing: 10) {
            Image(systemName: "bubble.left.and.bubble.right.fill")
                .font(.system(size: 30, weight: .semibold))
                .foregroundStyle(AlSaadBrand.gold)
            Text("ابدأ الحديث بكلمة طيبة")
                .font(.headline)
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
            Text("ستظهر رسائلك هنا فور إرسالها.")
                .font(.subheadline)
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 42)
    }

    private func messageRow(_ item: DirectMessage) -> some View {
        HStack(alignment: .bottom, spacing: 8) {
            if item.sentByMe {
                Spacer(minLength: 44)
            }

            VStack(alignment: item.sentByMe ? .trailing : .leading, spacing: 5) {
                Text(item.body ?? "تم حذف الرسالة")
                    .font(.body)
                    .foregroundStyle(item.isDeleted == true ? .secondary : (colorScheme == .dark ? .white : AlSaadBrand.ink))
                    .multilineTextAlignment(.leading)
                    .textSelection(.enabled)

                HStack(spacing: 5) {
                    Text(Self.timeLabel(item.createdAt))
                    if item.sentByMe {
                        Image(systemName: item.readAt == nil ? "checkmark" : "checkmark.circle.fill")
                            .foregroundStyle(item.readAt == nil ? Color.secondary : AlSaadBrand.emerald)
                    }
                }
                .font(.caption2.weight(.medium))
                .foregroundStyle(.secondary)
            }
            .padding(.horizontal, 13)
            .padding(.vertical, 10)
            .background(
                item.sentByMe
                    ? AnyShapeStyle(
                        LinearGradient(
                            colors: [
                                AlSaadBrand.emerald.opacity(colorScheme == .dark ? 0.36 : 0.14),
                                AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.12 : 0.08)
                            ],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    : AnyShapeStyle(.ultraThinMaterial),
                in: RoundedRectangle(cornerRadius: 18, style: .continuous)
            )
            .overlay {
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .stroke(
                        item.sentByMe
                            ? AlSaadBrand.gold.opacity(0.18)
                            : AlSaadBrand.emerald.opacity(colorScheme == .dark ? 0.18 : 0.08),
                        lineWidth: 1
                    )
            }
            .contextMenu {
                if !item.sentByMe && item.isDeleted != true {
                    Button(role: .destructive) {
                        reportTarget = .message(publicId: item.publicId)
                    } label: {
                        Label("إبلاغ عن الرسالة", systemImage: "exclamationmark.bubble")
                    }
                }
            }

            if !item.sentByMe {
                Spacer(minLength: 44)
            }
        }
        .frame(maxWidth: .infinity)
    }

    @ViewBuilder
    private var composerArea: some View {
        if conversation.relationshipBlocked == true || store.canSend == false {
            HStack(spacing: 9) {
                Image(systemName: "nosign")
                    .foregroundStyle(AlSaadBrand.danger)
                Text("إرسال الرسائل غير متاح حالياً")
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity)
            .padding(.horizontal, 14)
            .padding(.vertical, 13)
            .background(.ultraThinMaterial)
            .overlay(alignment: .top) {
                Rectangle().fill(AlSaadBrand.gold.opacity(0.12)).frame(height: 1)
            }
        } else {
            HStack(alignment: .bottom, spacing: 10) {
                TextField("اكتب رسالة…", text: $store.draft, axis: .vertical)
                    .lineLimit(1...5)
                    .focused($composerFocused)
                    .padding(.horizontal, 13)
                    .padding(.vertical, 10)
                    .background(
                        colorScheme == .dark ? AlSaadBrand.nightRaised : Color.white.opacity(0.9),
                        in: RoundedRectangle(cornerRadius: 17, style: .continuous)
                    )
                    .overlay {
                        RoundedRectangle(cornerRadius: 17, style: .continuous)
                            .stroke(AlSaadBrand.emerald.opacity(colorScheme == .dark ? 0.24 : 0.12), lineWidth: 1)
                    }

                Button {
                    Task { await store.send() }
                } label: {
                    Group {
                        if store.sending {
                            ProgressView()
                                .tint(.white)
                        } else {
                            Image(systemName: "paperplane.fill")
                                .font(.headline)
                        }
                    }
                    .foregroundStyle(.white)
                    .frame(width: 48, height: 48)
                    .background(
                        LinearGradient(
                            colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        in: RoundedRectangle(cornerRadius: 16, style: .continuous)
                    )
                    .overlay {
                        RoundedRectangle(cornerRadius: 16, style: .continuous)
                            .stroke(AlSaadBrand.gold.opacity(0.45), lineWidth: 1)
                    }
                }
                .disabled(store.sending || store.draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                .opacity(store.draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? 0.48 : 1)
                .accessibilityLabel("إرسال الرسالة")
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 10)
            .background(.ultraThinMaterial)
            .overlay(alignment: .top) {
                Rectangle().fill(AlSaadBrand.gold.opacity(0.12)).frame(height: 1)
            }
        }
    }

    private var statusBanner: some View {
        HStack(spacing: 8) {
            Image(systemName: "info.circle.fill")
                .foregroundStyle(AlSaadBrand.gold)
            Text(store.message)
                .font(.caption.weight(.medium))
                .foregroundStyle(.secondary)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 8)
        .background(AlSaadBrand.gold.opacity(0.055))
    }

    private static func timeLabel(_ value: String) -> String {
        guard let date = parseAlSaadISO8601(value) else { return "" }
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "ar_IQ")
        formatter.dateStyle = .none
        formatter.timeStyle = .short
        return formatter.string(from: date)
    }
}
