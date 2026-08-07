import SwiftUI
import UIKit

@MainActor
struct MemberAvatarView: View {
    let publicId: String
    var size: CGFloat = 48

    @State private var image: UIImage?

    var body: some View {
        Group {
            if let image {
                Image(uiImage: image)
                    .resizable()
                    .scaledToFill()
            } else {
                Image(systemName: "person.crop.circle.fill")
                    .resizable()
                    .scaledToFit()
                    .foregroundStyle(.secondary)
                    .padding(4)
            }
        }
        .frame(width: size, height: size)
        .clipShape(Circle())
        .task(id: publicId) {
            guard image == nil else { return }
            if let data = try? await APIClient.shared.avatarData(publicId: publicId),
               let loaded = UIImage(data: data) {
                image = loaded
            }
        }
    }
}
