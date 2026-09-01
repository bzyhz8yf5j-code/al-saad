import SwiftUI

@MainActor
struct CommunityHubView: View {
    @State private var section = 0

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                NavigationLink {
                    NearbyMosquesView()
                } label: {
                    HStack(spacing: 12) {
                        ZStack {
                            Circle()
                                .fill(AlSaadBrand.gold.opacity(0.16))
                                .frame(width: 42, height: 42)
                            Image(systemName: "map.fill")
                                .foregroundStyle(AlSaadBrand.emeraldDeep)
                        }

                        VStack(alignment: .leading, spacing: 3) {
                            Text("قريب منك • أثر المكان")
                                .font(.headline)
                                .foregroundStyle(AlSaadBrand.emeraldDeep)
                            Text("اعثر على مسجد قريب أو أضف موقع مسجد موثوق")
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
                .buttonStyle(.plain)
                .padding(.horizontal, 12)
                .padding(.top, 10)
                .accessibilityHint("يفتح خريطة المساجد القريبة")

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
