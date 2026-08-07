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
                }
                .pickerStyle(.segmented)
                .padding(.horizontal, 16)
                .padding(.vertical, 10)

                if section == 0 {
                    MemberDirectoryView(embedded: true)
                } else {
                    GroupsView()
                }
            }
            .navigationTitle("مجتمع السعد")
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}
