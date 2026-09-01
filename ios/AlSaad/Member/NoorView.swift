import SwiftUI

struct NoorView: View {
    @EnvironmentObject private var session: SessionStore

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

                        VStack(alignment: .leading, spacing: 12) {
                            HStack {
                                VStack(alignment: .leading, spacing: 5) {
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
                                    .frame(width: 52, height: 52)
                                    .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 17, style: .continuous))
                            }

                            Text("قاعة النور ترتب لك أول خطوة بهدوء: ورد من القرآن، ذكر لليوم، محراب الصلاة، وصحبة نافعة.")
                                .font(.subheadline)
                                .foregroundStyle(.white.opacity(0.74))
                                .lineSpacing(4)
                        }
                        .alSaadHero()

                        Text("خطواتك الأولى")
                            .font(.title3.bold())
                            .foregroundStyle(AlSaadBrand.ink)
                            .padding(.top, 2)

                        NavigationLink {
                            MushafView()
                        } label: {
                            NoorCard(
                                icon: "book.closed.fill",
                                title: "أول ورد — المصحف الكامل",
                                text: "افتح المصحف العثماني صفحة بصفحة، واسحب بين الصفحات واحفظ موضعك لتكمل من حيث توقفت."
                            )
                        }
                        .buttonStyle(.plain)

                        NoorCard(
                            icon: "hands.sparkles.fill",
                            title: "ذكر اليوم",
                            text: "سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر."
                        )
                        NoorCard(
                            icon: "moon.stars.fill",
                            title: "محراب السعد",
                            text: "مواقيت الصلاة ومنبّه محلي هادئ بحسب مدينتك أو موقعك بعد الإذن."
                        )
                        NoorCard(
                            icon: "person.3.fill",
                            title: "مجتمع السعد",
                            text: "تواصل مع الأعضاء والمجالس ضمن إعدادات الخصوصية والحظر والإشراف المعتمدة."
                        )
                    }
                    .padding(.horizontal, 18)
                    .padding(.top, 14)
                    .padding(.bottom, 28)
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
                    }
                    .accessibilityLabel("إشعارات السعد")
                }
            }
        }
    }
}

private struct NoorCard: View {
    let icon: String
    let title: String
    let text: String

    var body: some View {
        HStack(alignment: .top, spacing: 14) {
            Image(systemName: icon)
                .font(.title3.weight(.semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 46, height: 46)
                .background(
                    LinearGradient(
                        colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    ),
                    in: RoundedRectangle(cornerRadius: 15, style: .continuous)
                )
                .overlay {
                    RoundedRectangle(cornerRadius: 15, style: .continuous)
                        .stroke(AlSaadBrand.gold.opacity(0.28), lineWidth: 1)
                }

            VStack(alignment: .leading, spacing: 7) {
                Text(title)
                    .font(.headline)
                    .foregroundStyle(AlSaadBrand.ink)
                Text(text)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .lineSpacing(3)
            }
            Spacer(minLength: 0)
        }
        .alSaadCard()
    }
}
