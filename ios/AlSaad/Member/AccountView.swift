import SwiftUI

struct AccountView: View {
    @EnvironmentObject private var session: SessionStore
    @Environment(\.colorScheme) private var colorScheme

    private var displayName: String {
        session.member?.profile?.displayName
            ?? session.member?.profile?.fullName
            ?? "عضو السعد"
    }

    private var initial: String {
        String(displayName.trimmingCharacters(in: .whitespacesAndNewlines).first ?? "س")
    }

    var body: some View {
        NavigationStack {
            ZStack {
                AlSaadScreenBackground()

                ScrollView {
                    VStack(spacing: 18) {
                        accountHero
                        avatarCard
                        impactCard
                        accountDestinations
                        securityCard
                        logoutCard
                    }
                    .padding(.horizontal, 18)
                    .padding(.top, 14)
                    .padding(.bottom, 34)
                }
                .refreshable { await session.refreshMember() }
            }
            .navigationTitle("الحساب")
            .navigationBarTitleDisplayMode(.inline)
        }
    }

    private var accountHero: some View {
        HStack(alignment: .center, spacing: 17) {
            ZStack {
                Circle()
                    .fill(.white.opacity(0.08))
                    .frame(width: 76, height: 76)
                Circle()
                    .stroke(AlSaadBrand.gold.opacity(0.34), lineWidth: 1)
                    .frame(width: 76, height: 76)
                Text(initial)
                    .font(.system(size: 30, weight: .bold, design: .rounded))
                    .foregroundStyle(AlSaadBrand.gold)
            }

            VStack(alignment: .leading, spacing: 6) {
                Text("حساب السعد")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                Text(displayName)
                    .font(.title2.bold())
                    .foregroundStyle(.white)
                    .lineLimit(1)
                if let email = session.member?.email, !email.isEmpty {
                    Text(email)
                        .font(.caption)
                        .foregroundStyle(.white.opacity(0.66))
                        .lineLimit(1)
                        .environment(\.layoutDirection, .leftToRight)
                }
                HStack(spacing: 7) {
                    AccountHeroChip(title: "عضو السعد", icon: "checkmark.seal.fill")
                    AccountHeroChip(title: "خصوصيتك بيدك", icon: "lock.fill")
                }
            }

            Spacer(minLength: 0)
        }
        .alSaadHero()
    }

    private var avatarCard: some View {
        VStack(alignment: .leading, spacing: 13) {
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Text("الصورة الشخصية")
                        .font(.headline)
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                    Text("اختر الصورة التي تمثلك داخل مساحات السعد")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Image(systemName: "person.crop.circle.fill")
                    .font(.title2)
                    .foregroundStyle(AlSaadBrand.gold)
            }

            Divider().overlay(AlSaadBrand.gold.opacity(0.12))
            ProfileAvatarEditor()
                .tint(AlSaadBrand.emerald)
        }
        .alSaadCard()
    }

    private var impactCard: some View {
        NavigationLink {
            SaadImpactView()
        } label: {
            HStack(spacing: 15) {
                Image(systemName: "leaf.fill")
                    .font(.title2.weight(.semibold))
                    .foregroundStyle(AlSaadBrand.gold)
                    .frame(width: 54, height: 54)
                    .background(
                        LinearGradient(
                            colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        in: RoundedRectangle(cornerRadius: 17, style: .continuous)
                    )
                    .overlay {
                        RoundedRectangle(cornerRadius: 17, style: .continuous)
                            .stroke(AlSaadBrand.gold.opacity(0.3), lineWidth: 1)
                    }

                VStack(alignment: .leading, spacing: 5) {
                    Text("رحلة الأثر")
                        .font(.headline)
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                    Text("بطاقة السعد • الشجرة • الإنجازات")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }

                Spacer()
                Image(systemName: "chevron.left")
                    .font(.caption.bold())
                    .foregroundStyle(AlSaadBrand.gold)
            }
            .alSaadCard()
        }
        .buttonStyle(.plain)
        .accessibilityHint("يفتح بطاقة السعد والشجرة والإنجازات")
    }

    private var accountDestinations: some View {
        VStack(alignment: .leading, spacing: 11) {
            Text("إدارة الحساب")
                .font(.headline)
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                .padding(.horizontal, 2)

            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 11) {
                NavigationLink {
                    AccountSettingsView()
                } label: {
                    AccountDestinationCard(
                        icon: "slider.horizontal.3",
                        title: "الإعدادات",
                        subtitle: "الملف والخصوصية"
                    )
                }
                .buttonStyle(.plain)

                NavigationLink {
                    NotificationCenterView()
                } label: {
                    AccountDestinationCard(
                        icon: "bell.fill",
                        title: "الإشعارات",
                        subtitle: "مركز التنبيهات"
                    )
                }
                .buttonStyle(.plain)

                NavigationLink {
                    ModerationHistoryView()
                } label: {
                    AccountDestinationCard(
                        icon: "checkmark.shield.fill",
                        title: "البلاغات",
                        subtitle: "المراجعات والاعتراضات"
                    )
                }
                .buttonStyle(.plain)

                NavigationLink {
                    BlockedMembersView()
                } label: {
                    AccountDestinationCard(
                        icon: "person.crop.circle.badge.xmark",
                        title: "المحظورون",
                        subtitle: "إدارة الحظر"
                    )
                }
                .buttonStyle(.plain)
            }

            NavigationLink {
                SupportRequestView()
            } label: {
                HStack(spacing: 14) {
                    Image(systemName: "lifepreserver.fill")
                        .font(.headline.weight(.semibold))
                        .foregroundStyle(AlSaadBrand.gold)
                        .frame(width: 46, height: 46)
                        .background(
                            LinearGradient(
                                colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            ),
                            in: RoundedRectangle(cornerRadius: 14, style: .continuous)
                        )

                    VStack(alignment: .leading, spacing: 4) {
                        Text("الدعم المباشر")
                            .font(.subheadline.weight(.bold))
                            .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                        Text("أرسل طلباً خاصاً وتابع الرد من نفس المكان")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }

                    Spacer(minLength: 8)
                    Image(systemName: "chevron.left")
                        .font(.caption.bold())
                        .foregroundStyle(AlSaadBrand.gold)
                }
                .padding(15)
                .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
                .overlay {
                    RoundedRectangle(cornerRadius: 20, style: .continuous)
                        .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.23 : 0.16), lineWidth: 1)
                }
            }
            .buttonStyle(.plain)
            .accessibilityHint("يفتح مركز الدعم وطلبات المساعدة")
        }
    }

    private var securityCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Text("درع السعد")
                        .font(.headline)
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                    Text("أمان حسابك وجلسات الدخول")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Image(systemName: "lock.shield.fill")
                    .font(.title2)
                    .foregroundStyle(AlSaadBrand.gold)
            }

            NavigationLink {
                SecurityCenterView()
            } label: {
                HStack {
                    Label("الأجهزة والجلسات", systemImage: "iphone.gen3")
                        .font(.subheadline.weight(.semibold))
                    Spacer()
                    Image(systemName: "chevron.left")
                        .font(.caption.bold())
                }
                .foregroundStyle(colorScheme == .dark ? AlSaadBrand.gold : AlSaadBrand.emeraldDeep)
                .padding(14)
                .background(
                    colorScheme == .dark ? AlSaadBrand.nightRaised : AlSaadBrand.ivory.opacity(0.78),
                    in: RoundedRectangle(cornerRadius: 15, style: .continuous)
                )
            }
            .buttonStyle(.plain)

            VStack(spacing: 9) {
                SecurityAssuranceRow(icon: "key.fill", title: "الجلسة محفوظة بأمان في Keychain")
                SecurityAssuranceRow(icon: "iphone.gen3", title: "الجهاز مرتبط بمعرّف عشوائي")
                SecurityAssuranceRow(icon: "arrow.triangle.2.circlepath", title: "تجديد الدخول يتم تلقائياً")
            }
        }
        .alSaadCard()
    }

    private var logoutCard: some View {
        VStack(alignment: .leading, spacing: 11) {
            Text("إنهاء الجلسة")
                .font(.headline)
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
            Text("يُنهي تسجيل الدخول على هذا الجهاز فقط.")
                .font(.caption)
                .foregroundStyle(.secondary)

            Button(role: .destructive) {
                Task { await session.logout() }
            } label: {
                HStack {
                    if session.busy { ProgressView().tint(.white) }
                    Image(systemName: "rectangle.portrait.and.arrow.right")
                    Text("تسجيل الخروج")
                }
            }
            .buttonStyle(AlSaadDangerButtonStyle())
            .disabled(session.busy)
        }
        .alSaadCard()
    }
}

private struct AccountHeroChip: View {
    let title: String
    let icon: String

    var body: some View {
        Label(title, systemImage: icon)
            .font(.caption2.weight(.bold))
            .foregroundStyle(.white.opacity(0.86))
            .padding(.horizontal, 9)
            .padding(.vertical, 6)
            .background(.white.opacity(0.065), in: Capsule())
            .overlay {
                Capsule().stroke(AlSaadBrand.gold.opacity(0.16), lineWidth: 1)
            }
    }
}

private struct AccountDestinationCard: View {
    @Environment(\.colorScheme) private var colorScheme
    let icon: String
    let title: String
    let subtitle: String

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Image(systemName: icon)
                    .font(.headline.weight(.semibold))
                    .foregroundStyle(AlSaadBrand.gold)
                    .frame(width: 43, height: 43)
                    .background(
                        LinearGradient(
                            colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        in: RoundedRectangle(cornerRadius: 14, style: .continuous)
                    )
                Spacer()
                Image(systemName: "arrow.up.left")
                    .font(.caption.bold())
                    .foregroundStyle(AlSaadBrand.gold)
            }

            VStack(alignment: .leading, spacing: 3) {
                Text(title)
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                Text(subtitle)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineLimit(2)
            }
        }
        .frame(maxWidth: .infinity, minHeight: 122, alignment: .leading)
        .padding(15)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.23 : 0.16), lineWidth: 1)
        }
        .shadow(color: Color.black.opacity(colorScheme == .dark ? 0.13 : 0.045), radius: 14, y: 7)
    }
}

private struct SecurityAssuranceRow: View {
    let icon: String
    let title: String

    var body: some View {
        HStack(spacing: 10) {
            Image(systemName: icon)
                .font(.caption.weight(.bold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 30, height: 30)
                .background(AlSaadBrand.gold.opacity(0.09), in: RoundedRectangle(cornerRadius: 9, style: .continuous))
            Text(title)
                .font(.caption)
                .foregroundStyle(.secondary)
            Spacer(minLength: 0)
            Image(systemName: "checkmark.circle.fill")
                .font(.caption)
                .foregroundStyle(AlSaadBrand.emerald)
        }
    }
}
