import SwiftUI

struct NoorView: View {
    @EnvironmentObject private var session: SessionStore
    @Environment(\.colorScheme) private var colorScheme

    private var name: String {
        session.member?.profile?.displayName
            ?? session.member?.profile?.fullName
            ?? session.member?.email?.split(separator: "@").first.map(String.init)
            ?? "عضو السعد"
    }

    var body: some View {
        NavigationStack {
            ZStack {
                AlSaadScreenBackground()

                ScrollView {
                    VStack(alignment: .leading, spacing: 18) {
                        MemberStatusStripView()
                            .padding(.horizontal, -18)

                        VStack(alignment: .leading, spacing: 13) {
                            HStack(alignment: .top) {
                                VStack(alignment: .leading, spacing: 6) {
                                    Text("بداية السعد")
                                        .font(.caption.weight(.bold))
                                        .foregroundStyle(AlSaadBrand.gold)
                                    Text("السلام عليكم، \(name)")
                                        .font(.title.bold())
                                        .foregroundStyle(.white)
                                }

                                Spacer(minLength: 12)

                                Image(systemName: "sparkles")
                                    .font(.title2.weight(.semibold))
                                    .foregroundStyle(AlSaadBrand.gold)
                                    .frame(width: 54, height: 54)
                                    .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                                    .overlay {
                                        RoundedRectangle(cornerRadius: 18, style: .continuous)
                                            .stroke(AlSaadBrand.gold.opacity(0.24), lineWidth: 1)
                                    }
                            }

                            Text("قاعة النور ترتب لك أول خطوة بهدوء: ورد من القرآن، ذكر لليوم، محراب الصلاة، وصحبة نافعة.")
                                .font(.subheadline)
                                .foregroundStyle(.white.opacity(0.76))
                                .lineSpacing(4)

                            HStack(spacing: 8) {
                                NoorHeroChip(title: "ورد")
                                NoorHeroChip(title: "ذكر")
                                NoorHeroChip(title: "صلاة")
                                NoorHeroChip(title: "قريب منك")
                            }
                        }
                        .alSaadHero()

                        VStack(alignment: .leading, spacing: 5) {
                            Text("خطواتك الأولى")
                                .font(.title3.bold())
                                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                            Text("أربع محطات خفيفة تكفي لبدء يومك")
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                        }
                        .padding(.top, 2)

                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                NoorStepPill(number: "01", title: "المصحف")
                                NoorStepPill(number: "02", title: "الذكر")
                                NoorStepPill(number: "03", title: "المحراب")
                                NoorStepPill(number: "04", title: "المجتمع")
                            }
                            .padding(.vertical, 2)
                        }

                        NavigationLink {
                            MushafView()
                        } label: {
                            NoorCard(
                                step: "01",
                                icon: "book.closed.fill",
                                title: "أول ورد — المصحف الكامل",
                                text: "افتح المصحف العثماني صفحة بصفحة، واسحب بين الصفحات واحفظ موضعك لتكمل من حيث توقفت.",
                                featured: true
                            )
                        }
                        .buttonStyle(.plain)

                        NoorCard(
                            step: "02",
                            icon: "hands.sparkles.fill",
                            title: "ذكر اليوم",
                            text: "سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر."
                        )
                        NoorCard(
                            step: "03",
                            icon: "moon.stars.fill",
                            title: "محراب السعد",
                            text: "مواقيت الصلاة ومنبّه محلي هادئ بحسب مدينتك أو موقعك بعد الإذن."
                        )
                        NoorCard(
                            step: "04",
                            icon: "person.3.fill",
                            title: "مجتمع السعد",
                            text: "تواصل مع الأعضاء والمجالس ضمن إعدادات الخصوصية والحظر والإشراف المعتمدة."
                        )
                    }
                    .padding(.horizontal, 18)
                    .padding(.top, 14)
                    .padding(.bottom, 32)
                }
            }
            .navigationTitle("قاعة النور")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    NavigationLink {
                        NotificationCenterView()
                    } label: {
                        Image(systemName: "bell.fill")
                            .foregroundStyle(AlSaadBrand.emerald)
                            .frame(width: 36, height: 36)
                            .background(.thinMaterial, in: Circle())
                    }
                    .accessibilityLabel("إشعارات السعد")
                }
            }
        }
    }
}

private struct NoorHeroChip: View {
    let title: String

    var body: some View {
        Text(title)
            .font(.caption2.weight(.bold))
            .foregroundStyle(.white.opacity(0.9))
            .padding(.horizontal, 10)
            .padding(.vertical, 6)
            .background(.white.opacity(0.07), in: Capsule())
            .overlay {
                Capsule()
                    .stroke(AlSaadBrand.gold.opacity(0.18), lineWidth: 1)
            }
    }
}

private struct NoorStepPill: View {
    @Environment(\.colorScheme) private var colorScheme
    let number: String
    let title: String

    var body: some View {
        HStack(spacing: 7) {
            Text(number)
                .font(.caption2.weight(.heavy))
                .foregroundStyle(AlSaadBrand.gold)
            Text(title)
                .font(.caption.weight(.semibold))
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 9)
        .background(.ultraThinMaterial, in: Capsule())
        .overlay {
            Capsule()
                .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.22 : 0.14), lineWidth: 1)
        }
    }
}

private struct NoorCard: View {
    @Environment(\.colorScheme) private var colorScheme
    let step: String
    let icon: String
    let title: String
    let text: String
    var featured: Bool = false

    var body: some View {
        HStack(alignment: .top, spacing: 14) {
            VStack(spacing: 7) {
                Image(systemName: icon)
                    .font(.title3.weight(.semibold))
                    .foregroundStyle(AlSaadBrand.gold)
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
                            .stroke(AlSaadBrand.gold.opacity(0.3), lineWidth: 1)
                    }

                Text(step)
                    .font(.caption2.weight(.heavy))
                    .foregroundStyle(AlSaadBrand.gold)
            }

            VStack(alignment: .leading, spacing: 7) {
                HStack(spacing: 7) {
                    Text(title)
                        .font(.headline)
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                    if featured {
                        Text("ابدأ هنا")
                            .font(.caption2.weight(.bold))
                            .foregroundStyle(AlSaadBrand.emeraldDeep)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 4)
                            .background(AlSaadBrand.gold.opacity(0.82), in: Capsule())
                    }
                }

                Text(text)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .lineSpacing(3)
            }
            Spacer(minLength: 0)
        }
        .alSaadCard()
        .overlay(alignment: .leading) {
            if featured {
                Capsule()
                    .fill(AlSaadBrand.gold)
                    .frame(width: 3, height: 48)
                    .padding(.leading, 7)
            }
        }
    }
}
