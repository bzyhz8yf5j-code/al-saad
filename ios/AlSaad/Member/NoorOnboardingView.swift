import SwiftUI

struct NoorOnboardingView: View {
    @Environment(\.colorScheme) private var colorScheme
    let onFinish: () -> Void

    var body: some View {
        NavigationStack {
            ZStack {
                AlSaadScreenBackground()

                ScrollView {
                    VStack(spacing: 18) {
                        VStack(spacing: 10) {
                            AlSaadApprovedLogo(width: 124)

                            Text("قاعة النور")
                                .font(.caption.weight(.bold))
                                .foregroundStyle(AlSaadBrand.gold)

                            Text("أهلاً بك في السعد")
                                .font(.largeTitle.bold())
                                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                                .multilineTextAlignment(.center)

                            Text("هذه البداية تظهر بعد إنشاء الحساب فقط. اختر خطوة بسيطة الآن، وبعدها ستجد كل خدمة في مكانها الواضح داخل الرئيسية.")
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                                .multilineTextAlignment(.center)
                                .lineSpacing(4)
                                .padding(.horizontal, 10)
                        }
                        .padding(.top, 14)

                        VStack(spacing: 10) {
                            NavigationLink {
                                MushafView()
                            } label: {
                                NoorOnboardingRow(
                                    icon: "book.closed.fill",
                                    title: "ابدأ بالقرآن الكريم",
                                    subtitle: "افتح المصحف وابدأ من صفحة واحدة"
                                )
                            }
                            .buttonStyle(.plain)

                            NavigationLink {
                                MihrabView()
                            } label: {
                                NoorOnboardingRow(
                                    icon: "moon.stars.fill",
                                    title: "محراب السعد",
                                    subtitle: "مواقيت الصلاة والقبلة والتنبيهات"
                                )
                            }
                            .buttonStyle(.plain)

                            NavigationLink {
                                GroupsView()
                            } label: {
                                NoorOnboardingRow(
                                    icon: "person.3.fill",
                                    title: "مجلس مناسب",
                                    subtitle: "ادخل إلى المجالس واختر ما يناسبك"
                                )
                            }
                            .buttonStyle(.plain)

                            NavigationLink {
                                NearbyMosquesView()
                            } label: {
                                NoorOnboardingRow(
                                    icon: "map.fill",
                                    title: "قريب منك",
                                    subtitle: "اعثر على مسجد قريب بعد موافقتك"
                                )
                            }
                            .buttonStyle(.plain)
                        }

                        Button(action: onFinish) {
                            HStack(spacing: 9) {
                                Image(systemName: "house.fill")
                                Text("الدخول إلى الرئيسية")
                            }
                            .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(AlSaadPrimaryButtonStyle())
                        .accessibilityHint("يغلق قاعة النور وينتقل إلى الصفحة الرئيسية")

                        Text("يمكنك الرجوع لكل هذه الخدمات لاحقاً من الرئيسية. لا توجد خطوة إجبارية.")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                            .multilineTextAlignment(.center)
                            .padding(.horizontal, 16)
                    }
                    .padding(.horizontal, 18)
                    .padding(.vertical, 20)
                }
            }
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("تخطي") {
                        onFinish()
                    }
                    .foregroundStyle(AlSaadBrand.gold)
                }
            }
        }
    }
}

private struct NoorOnboardingRow: View {
    @Environment(\.colorScheme) private var colorScheme
    let icon: String
    let title: String
    let subtitle: String

    var body: some View {
        HStack(spacing: 13) {
            Image(systemName: icon)
                .font(.headline.weight(.semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 46, height: 46)
                .background(
                    LinearGradient(
                        colors: [AlSaadBrand.navy, AlSaadBrand.navyDeep],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    ),
                    in: RoundedRectangle(cornerRadius: 15, style: .continuous)
                )
                .overlay {
                    RoundedRectangle(cornerRadius: 15, style: .continuous)
                        .stroke(AlSaadBrand.gold.opacity(0.25), lineWidth: 1)
                }

            VStack(alignment: .leading, spacing: 4) {
                Text(title)
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                Text(subtitle)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineLimit(2)
            }

            Spacer(minLength: 8)

            Image(systemName: "chevron.left")
                .font(.caption.bold())
                .foregroundStyle(AlSaadBrand.gold)
        }
        .padding(14)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 19, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 19, style: .continuous)
                .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.22 : 0.14), lineWidth: 1)
        }
    }
}
