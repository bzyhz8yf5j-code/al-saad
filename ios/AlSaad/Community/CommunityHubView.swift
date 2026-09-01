import SwiftUI

@MainActor
struct CommunityHubView: View {
    @Environment(\.colorScheme) private var colorScheme
    @State private var section = 0

    var body: some View {
        NavigationStack {
            ZStack {
                AlSaadScreenBackground()

                VStack(spacing: 0) {
                    ScrollView(.vertical, showsIndicators: false) {
                        VStack(spacing: 14) {
                            communityHero

                            HStack(spacing: 10) {
                                NavigationLink {
                                    NearbyMosquesView()
                                } label: {
                                    CommunityFeatureCard(
                                        icon: "map.fill",
                                        title: "قريب منك",
                                        subtitle: "مساجد وأثر المكان"
                                    )
                                }
                                .buttonStyle(.plain)
                                .accessibilityHint("يفتح خريطة المساجد القريبة")

                                NavigationLink {
                                    SaadSeedView()
                                } label: {
                                    CommunityFeatureCard(
                                        icon: "leaf.fill",
                                        title: "بذرة السعد",
                                        subtitle: "فكرتك قد تصبح أثراً"
                                    )
                                }
                                .buttonStyle(.plain)
                                .accessibilityHint("يفتح مساحة بذرة السعد")
                            }

                            VStack(alignment: .leading, spacing: 9) {
                                Text("مساحات المجتمع")
                                    .font(.headline)
                                    .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)

                                Picker("مجتمع السعد", selection: $section) {
                                    Text("أعضاء").tag(0)
                                    Text("مجموعات").tag(1)
                                    Text("الأسرة").tag(2)
                                    Text("نور باقٍ").tag(3)
                                }
                                .pickerStyle(.segmented)
                            }
                            .padding(14)
                            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
                            .overlay {
                                RoundedRectangle(cornerRadius: 20, style: .continuous)
                                    .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.22 : 0.14), lineWidth: 1)
                            }
                        }
                        .padding(.horizontal, 14)
                        .padding(.top, 12)
                        .padding(.bottom, 10)
                    }
                    .frame(maxHeight: 315)

                    Divider()
                        .overlay(AlSaadBrand.gold.opacity(0.12))

                    Group {
                        switch section {
                        case 0:
                            MemberDirectoryView()
                        case 1:
                            GroupsView()
                        case 2:
                            FamilyView()
                        default:
                            LastingLightView()
                        }
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                }
            }
            .navigationTitle("مجتمع السعد")
            .navigationBarTitleDisplayMode(.inline)
        }
    }

    private var communityHero: some View {
        HStack(alignment: .center, spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                Text("مجتمع السعد")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                Text("صحبة نافعة، بأمان")
                    .font(.title3.bold())
                    .foregroundStyle(.white)
                Text("أعضاء ومجموعات وأسرة ومساحات رحمة ضمن خصوصية واضحة.")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.74))
                    .lineSpacing(3)
            }

            Spacer(minLength: 10)

            Image(systemName: "person.3.fill")
                .font(.title2.weight(.semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 54, height: 54)
                .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                .overlay {
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .stroke(AlSaadBrand.gold.opacity(0.24), lineWidth: 1)
                }
        }
        .alSaadHero()
    }
}

private struct CommunityFeatureCard: View {
    @Environment(\.colorScheme) private var colorScheme
    let icon: String
    let title: String
    let subtitle: String

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Image(systemName: icon)
                    .font(.headline.weight(.semibold))
                    .foregroundStyle(AlSaadBrand.gold)
                    .frame(width: 42, height: 42)
                    .background(
                        LinearGradient(
                            colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        in: RoundedRectangle(cornerRadius: 14, style: .continuous)
                    )
                    .overlay {
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .stroke(AlSaadBrand.gold.opacity(0.24), lineWidth: 1)
                    }

                Spacer()

                Image(systemName: "arrow.up.left")
                    .font(.caption.weight(.bold))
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
        .frame(maxWidth: .infinity, minHeight: 116, alignment: .leading)
        .padding(14)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.24 : 0.16), lineWidth: 1)
        }
        .shadow(color: Color.black.opacity(colorScheme == .dark ? 0.14 : 0.045), radius: 14, y: 7)
    }
}
