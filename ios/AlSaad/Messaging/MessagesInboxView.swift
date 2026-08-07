import SwiftUI

@MainActor
struct MessagesInboxView: View {
    @StateObject private var store = MessagingStore()

    var body: some View {
        NavigationStack {
            List {
                if !store.message.isEmpty {
                    Section {
                        Text(store.message)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }

                ForEach(store.conversations) { conversation in
                    NavigationLink {
                        ChatView(conversation: conversation)
                    } label: {
                        HStack(spacing: 12) {
                            MemberAvatarView(publicId: conversation.participant.publicId, size: 48)
                            VStack(alignment: .leading, spacing: 5) {
                                HStack {
                                    Text(conversation.participant.displayName)
                                        .font(.headline)
                                    Spacer()
                                    if let unread = conversation.unreadCount, unread > 0 {
                                        Text(String(unread))
                                            .font(.caption2.bold())
                                            .foregroundStyle(.white)
                                            .padding(.horizontal, 7)
                                            .padding(.vertical, 3)
                                            .background(.tint, in: Capsule())
                                    }
                                }

                                if let last = conversation.lastMessage {
                                    Text(last.body ?? "تم حذف الرسالة")
                                        .font(.subheadline)
                                        .foregroundStyle(.secondary)
                                        .lineLimit(1)
                                } else {
                                    Text("ابدأ المحادثة")
                                        .font(.subheadline)
                                        .foregroundStyle(.secondary)
                                }

                                if conversation.relationshipBlocked == true {
                                    Label("التواصل متوقف بسبب الحظر", systemImage: "nosign")
                                        .font(.caption)
                                        .foregroundStyle(.red)
                                }
                            }
                        }
                        .padding(.vertical, 5)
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
            .navigationTitle("الرسائل")
            .task { await store.load() }
            .refreshable { await store.load() }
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
        }
    }
}
