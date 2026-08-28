import SwiftUI

@MainActor
struct CommunityHubView: View {
    @State private var section = 0

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                Picker("مجتمع السعد", selection: $section) {
                    Text("الأعضاء").tag(0)
                    Text("المجموعات").tag(1)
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
