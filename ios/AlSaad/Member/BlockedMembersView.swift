import SwiftUI

@MainActor
struct BlockedMembersView: View {
    @Environment(\.colorScheme) private var colorScheme
    @State private var members: [BlockedMember] = []
    @State private var loading = true
    @State private var message = ""

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            ScrollView {
                VStack(spacing: 16) {
                    blockedHero

                    if !message.isEmpty {
                        HStack(spacing: 9) {
                            Image(systemName: members.isEmpty ? "info.circle.fill" : "checkmark.circle.fill")
                                .foregroundStyle(AlSaadBrand.emerald)
                            Text(message)
                                .font(.footnote.weight(.semibold))
                                .foregroundStyle(.secondary)
                            Spacer(minLength: 0)
                        }
                        .padding(13)
                        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 15, style: .continuous))
                    }

                    if loading && members.isEmpty {
                        VStack(spacing: 12) {
                            ProgressView()
                                .controlSize(.large)
                                .tint(AlSaadBrand.gold)
                            Text("جارٍ تحميل القائمة…")
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                        }
                        .alSaadCard()
                    } else if members.isEmpty {
                        VStack(spacing: 12) {
                            Image(systemName: "person.crop.circle.badge.checkmark")
                                .font(.system(size: 38, weight: .medium))
                                .foregroundStyle(AlSaadBrand.gold)
                            Text("لا توجد حسابات محظورة")
                                .font(.headline)
                                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                            Text("أي حساب تقوم بحظره سيظهر هنا ويمكنك إلغاء حظره في أي وقت.")
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                                .multilineTextAlignment(.center)
                        }
                        .frame(maxWidth: .infinity)
                        .alSaadCard()
                    } else {
                        LazyVStack(spacing: 11) {
                            ForEach(members) { member in
                                blockedMemberCard(member)
                            }
                        }
                    }
                }
                .padding(.horizontal, 18)
                .padding(.top, 14)
                .padding(.bottom, 32)
            }
            .refreshable { await load() }
        }
        .navigationTitle("الحسابات المحظورة")
        .navigationBarTitleDisplayMode(.inline)
        .task { await load() }
    }

    private var blockedHero: some View {
        HStack(spacing: 15) {
            VStack(alignment: .leading, spacing: 6) {
                Text("الخصوصية والتواصل")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                Text("الحسابات المحظورة")
                    .font(.title2.bold())
                    .foregroundStyle(.white)
                Text("راجع قائمة الحظر وأعد فتح التواصل عندما تختار.")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.72))
            }
            Spacer(minLength: 8)
            Image(systemName: "person.crop.circle.badge.xmark")
                .font(.title2.weight(.semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 54, height: 54)
                .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                .overlay {
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .stroke(AlSaadBrand.gold.opacity(0.23), lineWidth: 1)
                }
        }
        .alSaadHero()
    }

    private func blockedMemberCard(_ member: BlockedMember) -> some View {
        HStack(spacing: 13) {
            MemberAvatarView(publicId: member.publicId, size: 52)
                .overlay {
                    Circle().stroke(AlSaadBrand.gold.opacity(0.2), lineWidth: 1)
                }

            VStack(alignment: .leading, spacing: 4) {
                Text(member.displayName)
                    .font(.headline)
                    .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                Text(member.publicId)
                    .font(.caption.monospaced())
                    .foregroundStyle(.secondary)
                    .environment(\.layoutDirection, .leftToRight)
                if let reason = member.reason, !reason.isEmpty {
                    Text(reason)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .lineLimit(2)
                }
            }

            Spacer(minLength: 6)

            Button("إلغاء الحظر") {
                Task { await unblock(member) }
            }
            .buttonStyle(.bordered)
            .tint(AlSaadBrand.emerald)
        }
        .padding(16)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.22 : 0.14), lineWidth: 1)
        }
        .shadow(color: Color.black.opacity(colorScheme == .dark ? 0.13 : 0.04), radius: 13, y: 6)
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
