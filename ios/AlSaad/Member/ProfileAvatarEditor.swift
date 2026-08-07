import PhotosUI
import SwiftUI
import UIKit

struct ProfileAvatarEditor: View {
    @EnvironmentObject private var session: SessionStore
    @State private var selection: PhotosPickerItem?
    @State private var image: UIImage?
    @State private var loading = false
    @State private var message = ""

    var body: some View {
        VStack(spacing: 14) {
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
                        .padding(8)
                }
            }
            .frame(width: 104, height: 104)
            .clipShape(Circle())
            .overlay(Circle().stroke(.quaternary, lineWidth: 1))

            HStack {
                PhotosPicker(selection: $selection, matching: .images) {
                    Label("اختيار صورة", systemImage: "photo.on.rectangle")
                }
                .buttonStyle(.borderedProminent)
                .disabled(loading)

                if image != nil {
                    Button("حذف", role: .destructive) {
                        Task { await remove() }
                    }
                    .buttonStyle(.bordered)
                    .disabled(loading)
                }
            }

            if loading {
                ProgressView("جارٍ تحديث الصورة…")
                    .font(.caption)
            }

            if !message.isEmpty {
                Text(message)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
            }
        }
        .frame(maxWidth: .infinity)
        .task { await loadCurrentAvatar() }
        .onChange(of: selection?.itemIdentifier) { _, _ in
            guard let item = selection else { return }
            Task { await importSelection(item) }
        }
    }

    private func loadCurrentAvatar() async {
        guard image == nil, let publicId = session.member?.publicId else { return }
        if let data = try? await APIClient.shared.avatarData(publicId: publicId),
           let loaded = UIImage(data: data) {
            image = loaded
        }
    }

    private func importSelection(_ item: PhotosPickerItem) async {
        loading = true
        message = ""
        defer { loading = false }

        do {
            guard let original = try await item.loadTransferable(type: Data.self),
                  let uiImage = UIImage(data: original),
                  let jpeg = uiImage.jpegData(compressionQuality: 0.82)
            else {
                message = "تعذر قراءة الصورة المختارة."
                return
            }

            guard jpeg.count <= 5 * 1024 * 1024 else {
                message = "الصورة كبيرة جداً بعد الضغط. اختر صورة أصغر من 5MB."
                return
            }

            let updated = try await APIClient.shared.replaceAvatar(jpegData: jpeg)
            session.applyMember(updated)
            image = UIImage(data: jpeg)
            message = "تم تحديث الصورة الشخصية."
        } catch {
            message = error.localizedDescription
        }
    }

    private func remove() async {
        loading = true
        message = ""
        defer { loading = false }

        do {
            let updated = try await APIClient.shared.removeAvatar()
            session.applyMember(updated)
            image = nil
            selection = nil
            message = "تم حذف الصورة الشخصية."
        } catch {
            message = error.localizedDescription
        }
    }
}
