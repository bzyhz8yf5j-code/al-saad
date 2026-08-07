import SwiftUI

@MainActor
struct BlockedMembersView: View {
    @State private var members: [BlockedMember] = []
    @State private var loading = true
    @State private var message = ""

    var body: some View {
        List {
            if !message.isEmpty {
                Section {
                    Text(message)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }

            ForEach(members) { member in
                HStack(spacing: 12) {
                    MemberAvatarView(publicId: member.publicId, size: 42)
                    VStack(alignment: .leading, spacing: 4) {
                        Text(member.displayName)
                            .font(.headline)
                        Text(member.publicId)
                            .font(.caption.monospaced())
                            .foregroundStyle(.secondary)
                            .environment(\.layoutDirection, .leftToRight)
                        if let reason = member.reason, !reason.isEmpty {
                            Text(reason)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                    Spacer()
                    Button("إلغاء الحظر") {
                        Task { await unblock(member) }
                    }
                    .buttonStyle(.bordered)
                }
                .padding(.vertical, 4)
            }

            if loading {
                HStack {
                    Spacer()
                    ProgressView()
                    Spacer()
                }
            }
        }
        .navigationTitle("الحسابات المحظورة")
        .task { await load() }
        .refreshable { await load() }
    }

    private func load() async {
        loading = true
        defer { loading = false }
        do {
            members = try await APIClient.shared.blockedMembers()
            message = members.isEmpty ? "لا توجد حسابات محظورة حالياً." : ""
        } catch {
            message = error.localizedDescription
        }
    }

    private func unblock(_ member: BlockedMember) async {
        do {
            _ = try await APIClient.shared.unblockMember(publicId: member.publicId)
            members.removeAll { $0.publicId == member.publicId }
            message = "تم إلغاء حظر \(member.displayName)."
        } catch {
            message = error.localizedDescription
        }
    }
}
