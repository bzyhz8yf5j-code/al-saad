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
                AlSaadAvatarFallback(size: size)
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


@MainActor
struct AlSaadAvatarFallback: View {
    let size: CGFloat

    var body: some View {
        Image("AlSaadApprovedLogo")
            .resizable()
            .interpolation(.high)
            .antialiased(true)
            .scaledToFit()
            .padding(max(5, size * 0.13))
            .frame(width: size, height: size)
            .background(AlSaadBrand.ivory)
            .accessibilityLabel("شعار السعد")
    }
}
