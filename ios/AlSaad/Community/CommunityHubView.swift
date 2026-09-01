import SwiftUI

@MainActor
struct CommunityHubView: View {
    @State private var section = 0

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                VStack(spacing: 10) {
                    NavigationLink {
                        NearbyMosquesView()
                    } label: {
                        CommunityFeatureCard(
                            icon: "map.fill",
                            title: "قريب منك • أثر المكان",
                            subtitle: "اعثر على مسجد قريب أو أضف موقع مسجد موثوق"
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
                            subtitle: "أرسل فكرة، تابع مراجعتها، وشاهد الأفكار المعتمدة"
                        )
                    }
                    .buttonStyle(.plain)
                    .accessibilityHint("يفتح مساحة بذرة السعد")
                }
                .padding(.horizontal, 12)
                .padding(.top, 10)

                Picker("مجتمع السعد", selection: $section) {
                    Text("أعضاء").tag(0)
                    Text("مجموعات").tag(1)
                    Text("الأسرة").tag(2)
                    Text("نور باقٍ").tag(3)
                }
                .pickerStyle(.segmented)
                .padding(.horizontal, 12)
                .padding(.vertical, 10)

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
            .navigationTitle("مجتمع السعد")
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}

private struct CommunityFeatureCard: View {
    let icon: String
    let title: String
    let subtitle: String

    var body: some View {
        HStack(spacing: 12) {
            ZStack {
                Circle()
                    .fill(AlSaadBrand.gold.opacity(0.16))
                    .frame(width: 42, height: 42)
                Image(systemName: icon)
                    .foregroundStyle(AlSaadBrand.emeraldDeep)
            }

            VStack(alignment: .leading, spacing: 3) {
                Text(title)
                    .font(.headline)
                    .foregroundStyle(AlSaadBrand.emeraldDeep)
                Text(subtitle)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineLimit(2)
            }

            Spacer()
            Image(systemName: "chevron.left")
                .font(.caption.weight(.bold))
                .foregroundStyle(AlSaadBrand.gold)
        }
        .padding(12)
        .background(AlSaadBrand.ivory.opacity(0.72), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 18, style: .continuous)
                .stroke(AlSaadBrand.gold.opacity(0.28), lineWidth: 1)
        }
    }
}
