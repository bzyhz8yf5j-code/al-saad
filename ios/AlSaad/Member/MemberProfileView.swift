import SwiftUI

@MainActor
struct MemberProfileView: View {
    let publicId: String

    @Environment(\.colorScheme) private var colorScheme
    @State private var profile: MemberPublicProfile?
    @State private var conversation: DirectConversation?
    @State private var reportTarget: ReportTarget?
    @State private var loading = true
    @State private var working = false
    @State private var blocked = false
    @State private var message = ""
    @State private var confirmBlock = false

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            Group {
                if loading {
                    VStack(spacing: 14) {
                        ProgressView()
                            .controlSize(.large)
                            .tint(AlSaadBrand.gold)
                        Text("جارٍ تحميل الملف…")
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(.secondary)
                    }
                    .alSaadCard()
                    .padding(24)
                } else if let profile {
                    ScrollView {
                        VStack(spacing: 18) {
                            profileHero(profile)

                            if let biography = profile.biography, !biography.isEmpty {
                                profileBiography(biography)
                            }

                            profileDetails(profile)

                            if !message.isEmpty {
                                HStack(spacing: 9) {
                                    Image(systemName: blocked ? "exclamationmark.triangle.fill" : "info.circle.fill")
                                    Text(message)
                                        .font(.footnote)
                                }
                                .foregroundStyle(blocked ? AlSaadBrand.danger : .secondary)
                                .padding(13)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 15, style: .continuous))
                            }

                            if !blocked {
                                actionPanel(profile)
                            }
                        }
                        .padding(.horizontal, 18)
                        .padding(.top, 14)
                        .padding(.bottom, 32)
                    }
                } else {
                    ContentUnavailableView(
                        "الملف غير متاح",
                        systemImage: "person.crop.circle.badge.questionmark",
                        description: Text(message.isEmpty ? "قد يكون الملف خاصاً أو غير متاح لك." : message)
                    )
                    .padding(24)
                }
            }
        }
        .navigationTitle("ملف العضو")
        .navigationBarTitleDisplayMode(.inline)
        .task { await load() }
        .confirmationDialog(
            "حظر هذا العضو؟",
            isPresented: $confirmBlock,
            titleVisibility: .visible
        ) {
            Button("حظر العضو", role: .destructive) {
                Task { await block() }
            }
            Button("إلغاء", role: .cancel) {}
        } message: {
            Text("سيُمنع البحث والوصول المتبادل للملف والرسائل والدعوات وفق قواعد السعد.")
        }
        .sheet(item: $conversation) { value in
            NavigationStack {
                ChatView(conversation: value)
            }
        }
        .sheet(item: $reportTarget) { target in
            ReportSheet(target: target)
        }
    }

    private func profileHero(_ profile: MemberPublicProfile) -> some View {
        VStack(spacing: 14) {
            HStack(alignment: .center, spacing: 16) {
                MemberAvatarView(publicId: profile.publicId, size: 98)
                    .overlay {
                        Circle()
                            .stroke(AlSaadBrand.gold.opacity(0.42), lineWidth: 2)
                            .padding(-4)
                    }

                VStack(alignment: .leading, spacing: 5) {
                    Text("ملف عضو السعد")
                        .font(.caption.weight(.bold))
                        .foregroundStyle(AlSaadBrand.gold)
                    Text(profile.displayName)
                        .font(.title2.bold())
                        .foregroundStyle(.white)
                    if let fullName = profile.fullName, fullName != profile.displayName {
                        Text(fullName)
                            .font(.subheadline)
                            .foregroundStyle(.white.opacity(0.7))
                    }
                    Text(profile.publicId)
                        .font(.caption.monospaced())
                        .foregroundStyle(.white.opacity(0.56))
                        .environment(\.layoutDirection, .leftToRight)
                }

                Spacer(minLength: 0)
            }

            HStack(spacing: 8) {
                ProfileHeroChip(icon: "person.fill.checkmark", title: "عضو السعد")
                ProfileHeroChip(icon: "hand.raised.fill", title: "وفق الخصوصية")
                Spacer(minLength: 0)
            }
        }
        .alSaadHero()
    }

    private func profileBiography(_ biography: String) -> some View {
        VStack(alignment: .leading, spacing: 9) {
            Label("نبذة", systemImage: "quote.opening")
                .font(.headline)
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
            Text(biography)
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .lineSpacing(4)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .alSaadCard()
    }

    private func profileDetails(_ profile: MemberPublicProfile) -> some View {
        VStack(alignment: .leading, spacing: 13) {
            Label("معلومات ظاهرة", systemImage: "rectangle.and.text.magnifyingglass")
                .font(.headline)
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)

            VStack(spacing: 10) {
                detailRow("المدينة", icon: "building.2.fill", value: profile.city)
                detailRow("الدولة", icon: "globe.asia.australia.fill", value: profile.countryCode)
                detailRow("الجنس", icon: "person.fill", value: genderLabel(profile.gender))
                detailRow("تاريخ الميلاد", icon: "calendar", value: profile.birthDate.map { String($0.prefix(10)) })
            }
        }
        .alSaadCard()
    }

    private func actionPanel(_ profile: MemberPublicProfile) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("التواصل")
                .font(.headline)
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)

            Button {
                Task { await openChat() }
            } label: {
                Label(working ? "جارٍ الفتح…" : "مراسلة العضو", systemImage: "message.fill")
            }
            .buttonStyle(AlSaadPrimaryButtonStyle())
            .disabled(working || !profile.canDirectMessage)

            HStack(spacing: 10) {
                Button(role: .destructive) {
                    reportTarget = .user(publicId: profile.publicId, name: profile.displayName)
                } label: {
                    Label("إبلاغ", systemImage: "exclamationmark.bubble")
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(.bordered)
                .tint(AlSaadBrand.danger)
                .disabled(working)

                Button(role: .destructive) {
                    confirmBlock = true
                } label: {
                    Label("حظر", systemImage: "person.crop.circle.badge.xmark")
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(.bordered)
                .tint(AlSaadBrand.danger)
                .disabled(working)
            }
        }
        .alSaadCard()
    }

    private func detailRow(_ title: String, icon: String, value: String?) -> some View {
        HStack(spacing: 10) {
            Image(systemName: icon)
                .font(.caption.weight(.bold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 30, height: 30)
                .background(AlSaadBrand.gold.opacity(0.09), in: RoundedRectangle(cornerRadius: 9, style: .continuous))
            Text(title)
                .font(.subheadline)
                .foregroundStyle(.secondary)
            Spacer()
            Text((value?.isEmpty == false ? value : nil) ?? "غير ظاهر")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
        }
        .padding(.vertical, 2)
    }

    private func genderLabel(_ value: String?) -> String? {
        switch value {
        case "MALE": return "ذكر"
        case "FEMALE": return "أنثى"
        default: return nil
        }
    }

    private func load() async {
        loading = true
        defer { loading = false }
        do {
            profile = try await APIClient.shared.memberProfile(publicId: publicId)
            message = ""
        } catch {
            profile = nil
            message = error.localizedDescription
        }
    }

    private func openChat() async {
        working = true
        message = ""
        defer { working = false }
        do {
            conversation = try await APIClient.shared.openDirectConversation(publicId: publicId)
        } catch {
            message = error.localizedDescription
        }
    }

    private func block() async {
        working = true
        message = ""
        defer { working = false }
        do {
            _ = try await APIClient.shared.blockMember(publicId: publicId)
            blocked = true
            conversation = nil
            profile = nil
            message = "تم حظر العضو. يمكنك إدارة الحسابات المحظورة من إعدادات الحساب."
        } catch {
            message = error.localizedDescription
        }
    }
}

private struct ProfileHeroChip: View {
    let icon: String
    let title: String

    var body: some View {
        Label(title, systemImage: icon)
            .font(.caption2.weight(.bold))
            .foregroundStyle(.white.opacity(0.84))
            .padding(.horizontal, 10)
            .padding(.vertical, 6)
            .background(.white.opacity(0.065), in: Capsule())
            .overlay {
                Capsule().stroke(AlSaadBrand.gold.opacity(0.16), lineWidth: 1)
            }
    }
}
