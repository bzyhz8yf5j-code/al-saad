import SwiftUI

@MainActor
struct ChatView: View {
    let conversation: DirectConversation
    @StateObject private var store: ChatStore
    @State private var reportTarget: ReportTarget?

    init(conversation: DirectConversation) {
        self.conversation = conversation
        _store = StateObject(wrappedValue: ChatStore(conversation: conversation))
    }

    var body: some View {
        VStack(spacing: 0) {
            ScrollViewReader { proxy in
                ScrollView {
                    LazyVStack(spacing: 10) {
                        if store.loading && store.messages.isEmpty {
                            ProgressView("جارٍ تحميل الرسائل…")
                                .padding(.top, 30)
                        }

                        ForEach(store.messages) { item in
                            HStack {
                                if item.sentByMe { Spacer(minLength: 44) }
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(item.body ?? "تم حذف الرسالة")
                                        .foregroundStyle(item.isDeleted == true ? .secondary : .primary)
                                    Text(Self.timeLabel(item.createdAt))
                                        .font(.caption2)
                                        .foregroundStyle(.secondary)
                                }
                                .padding(.horizontal, 13)
                                .padding(.vertical, 9)
                                .background(
                                    item.sentByMe ? Color.accentColor.opacity(0.16) : Color.secondary.opacity(0.10),
                                    in: RoundedRectangle(cornerRadius: 16, style: .continuous)
                                )
                                if !item.sentByMe { Spacer(minLength: 44) }
                            }
                            .id(item.id)
                            .contextMenu {
                                if !item.sentByMe && item.isDeleted != true {
                                    Button(role: .destructive) {
                                        reportTarget = .message(publicId: item.publicId)
                                    } label: {
                                        Label("إبلاغ عن الرسالة", systemImage: "exclamationmark.bubble")
                                    }
                                }
                            }
                        }
                    }
                    .padding(14)
                }
                .onChange(of: store.messages.count) { _, _ in
                    if let last = store.messages.last {
                        withAnimation { proxy.scrollTo(last.id, anchor: .bottom) }
                    }
                }
            }

            Divider()

            if conversation.relationshipBlocked == true || store.canSend == false {
                Label("إرسال الرسائل غير متاح حالياً", systemImage: "nosign")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
                    .padding()
            } else {
                HStack(alignment: .bottom, spacing: 10) {
                    TextField("اكتب رسالة…", text: $store.draft, axis: .vertical)
                        .lineLimit(1...5)
                        .textFieldStyle(.roundedBorder)

                    Button {
                        Task { await store.send() }
                    } label: {
                        if store.sending {
                            ProgressView()
                        } else {
                            Image(systemName: "paperplane.fill")
                                .font(.title3)
                        }
                    }
                    .buttonStyle(.borderedProminent)
                    .disabled(store.sending || store.draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
                .padding(12)
            }

            if !store.message.isEmpty {
                Text(store.message)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .padding(.horizontal, 12)
                    .padding(.bottom, 8)
            }
        }
        .navigationTitle(conversation.participant.displayName)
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
            }
        }
        .sheet(item: $reportTarget) { target in
            ReportSheet(target: target)
        }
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
