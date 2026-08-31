import AVKit
import Foundation
import PhotosUI
import SwiftUI
import UniformTypeIdentifiers
import UIKit

@MainActor
struct MemberStatusStripView: View {
    @EnvironmentObject private var session: SessionStore
    @StateObject private var store = MemberStatusStore()
    @State private var showComposer = false
    @State private var viewerGroup: MemberStatusGroup?

    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            HStack {
                Text("الحالات")
                    .font(.headline)
                    .foregroundStyle(.primary)
                Spacer()
                if store.loading {
                    ProgressView()
                        .controlSize(.small)
                }
            }
            .padding(.horizontal, 20)

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 14) {
                    myStatusTile

                    ForEach(store.groups) { group in
                        Button {
                            viewerGroup = group
                        } label: {
                            StatusAvatarTile(
                                publicId: group.author.publicId,
                                displayName: group.author.displayName,
                                hasStatus: true,
                                containsPrayer: group.containsPrayer
                            )
                        }
                        .buttonStyle(.plain)
                    }
                }
                .padding(.horizontal, 20)
                .padding(.vertical, 3)
            }

            if !store.message.isEmpty {
                Text(store.message)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .padding(.horizontal, 20)
            }
        }
        .task { await store.load() }
        .refreshable { await store.load() }
        .sheet(isPresented: $showComposer) {
            AddMemberStatusView(store: store)
        }
        .sheet(item: $viewerGroup) { group in
            MemberStatusViewer(group: group, store: store)
        }
    }

    @ViewBuilder
    private var myStatusTile: some View {
        if let member = session.member {
            ZStack(alignment: .bottomLeading) {
                Button {
                    if let group = ownGroup {
                        viewerGroup = group
                    } else {
                        showComposer = true
                    }
                } label: {
                    StatusAvatarTile(
                        publicId: member.publicId,
                        displayName: "حالتي",
                        hasStatus: !store.activeMine.isEmpty,
                        containsPrayer: store.activeMine.contains { $0.kind == .prayer }
                    )
                }
                .buttonStyle(.plain)

                Button {
                    showComposer = true
                } label: {
                    Image(systemName: "plus")
                        .font(.caption.bold())
                        .foregroundStyle(AlSaadBrand.emeraldDeep)
                        .frame(width: 24, height: 24)
                        .background(AlSaadBrand.gold, in: Circle())
                        .overlay { Circle().stroke(Color(.systemBackground), lineWidth: 2) }
                }
                .buttonStyle(.plain)
                .offset(x: 2, y: -17)
                .accessibilityLabel("إضافة حالة")
            }
        }
    }

    private var ownGroup: MemberStatusGroup? {
        guard let first = store.activeMine.first else { return nil }
        return MemberStatusGroup(author: first.author, statuses: store.activeMine)
    }
}

private struct StatusAvatarTile: View {
    let publicId: String
    let displayName: String
    let hasStatus: Bool
    let containsPrayer: Bool

    private var ringColor: Color {
        containsPrayer ? AlSaadBrand.gold : AlSaadBrand.emerald
    }

    var body: some View {
        VStack(spacing: 6) {
            ZStack(alignment: .bottomLeading) {
                MemberAvatarView(publicId: publicId, size: 62)
                    .padding(4)
                    .overlay {
                        Circle()
                            .stroke(
                                hasStatus ? ringColor : AlSaadBrand.gold.opacity(0.24),
                                style: StrokeStyle(lineWidth: hasStatus ? 3 : 1, lineCap: .round)
                            )
                    }

                if containsPrayer {
                    Image(systemName: "hands.sparkles.fill")
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(AlSaadBrand.emeraldDeep)
                        .frame(width: 20, height: 20)
                        .background(AlSaadBrand.gold, in: Circle())
                        .overlay { Circle().stroke(Color(.systemBackground), lineWidth: 2) }
                        .offset(x: 1, y: 1)
                }
            }

            Text(displayName)
                .font(.caption)
                .foregroundStyle(.primary)
                .lineLimit(1)
                .frame(width: 74)
        }
    }
}

@MainActor
private struct AddMemberStatusView: View {
    @ObservedObject var store: MemberStatusStore
    @Environment(\.dismiss) private var dismiss
    @State private var kind: MemberStatusKind = .post
    @State private var statusText = ""
    @State private var selectedMedia: PhotosPickerItem?
    @State private var mediaData: Data?
    @State private var mediaMimeType = ""
    @State private var mediaFilename = ""
    @State private var mediaPreviewImage: UIImage?
    @State private var mediaIsVideo = false
    @State private var mediaLoading = false
    @State private var localMessage = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 18) {
                    Picker("نوع الحالة", selection: $kind) {
                        Text("نشر").tag(MemberStatusKind.post)
                        Text("دعاء").tag(MemberStatusKind.prayer)
                    }
                    .pickerStyle(.segmented)

                    PhotosPicker(
                        selection: $selectedMedia,
                        matching: .any(of: [.images, .videos])
                    ) {
                        HStack(spacing: 10) {
                            Image(systemName: "photo.on.rectangle.angled")
                                .foregroundStyle(AlSaadBrand.gold)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(mediaData == nil ? "إضافة صورة أو فيديو" : "تغيير الصورة أو الفيديو")
                                    .font(.headline)
                                Text("حتى 25 ميغابايت")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                            Spacer()
                            if mediaLoading {
                                ProgressView()
                            } else {
                                Image(systemName: "chevron.left")
                                    .foregroundStyle(.secondary)
                            }
                        }
                        .padding(14)
                        .background(Color(.secondarySystemGroupedBackground))
                        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                    }
                    .buttonStyle(.plain)
                    .disabled(mediaLoading || store.saving)

                    if let mediaPreviewImage {
                        ZStack(alignment: .topLeading) {
                            Image(uiImage: mediaPreviewImage)
                                .resizable()
                                .scaledToFit()
                                .frame(maxWidth: .infinity, maxHeight: 310)
                                .background(Color.black)
                                .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
                            removeMediaButton
                        }
                    } else if mediaIsVideo, mediaData != nil {
                        ZStack(alignment: .topLeading) {
                            VStack(spacing: 12) {
                                Image(systemName: "play.rectangle.fill")
                                    .font(.system(size: 48))
                                    .foregroundStyle(AlSaadBrand.gold)
                                Text("فيديو جاهز للنشر")
                                    .font(.headline)
                                    .foregroundStyle(.white)
                                Text(mediaFilename)
                                    .font(.caption)
                                    .foregroundStyle(.white.opacity(0.65))
                                    .lineLimit(1)
                            }
                            .frame(maxWidth: .infinity, minHeight: 190)
                            .padding()
                            .background(
                                LinearGradient(
                                    colors: [AlSaadBrand.emeraldDeep, Color.black],
                                    startPoint: .topLeading,
                                    endPoint: .bottomTrailing
                                )
                            )
                            .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
                            removeMediaButton
                        }
                    }

                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Label(
                                kind == .prayer ? "اكتب الدعاء" : "اكتب حالتك",
                                systemImage: kind == .prayer ? "hands.sparkles.fill" : "text.bubble.fill"
                            )
                            .font(.headline)
                            .foregroundStyle(kind == .prayer ? AlSaadBrand.gold : AlSaadBrand.emerald)
                            Spacer()
                            Text("\(statusText.count)/600")
                                .font(.caption.monospacedDigit())
                                .foregroundStyle(.secondary)
                        }

                        TextEditor(text: $statusText)
                            .frame(minHeight: mediaData == nil ? 180 : 110)
                            .padding(10)
                            .scrollContentBackground(.hidden)
                            .background(Color(.secondarySystemGroupedBackground))
                            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                            .overlay {
                                RoundedRectangle(cornerRadius: 18, style: .continuous)
                                    .stroke(
                                        kind == .prayer
                                            ? AlSaadBrand.gold.opacity(0.55)
                                            : AlSaadBrand.emerald.opacity(0.35),
                                        lineWidth: 1
                                    )
                            }
                            .onChange(of: statusText) { _, value in
                                if value.count > 600 {
                                    statusText = String(value.prefix(600))
                                }
                            }
                    }

                    HStack(spacing: 8) {
                        Image(systemName: "clock")
                            .foregroundStyle(AlSaadBrand.gold)
                        Text("تظهر الحالة للأعضاء المسموح لهم وتختفي تلقائياً بعد 24 ساعة.")
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                        Spacer()
                    }

                    if !localMessage.isEmpty {
                        Text(localMessage)
                            .font(.footnote)
                            .foregroundStyle(AlSaadBrand.danger)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }

                    if !store.message.isEmpty {
                        Text(store.message)
                            .font(.footnote)
                            .foregroundStyle(AlSaadBrand.danger)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }

                    Button {
                        Task { await publish() }
                    } label: {
                        HStack(spacing: 8) {
                            if store.saving { ProgressView().tint(.white) }
                            Image(systemName: kind == .prayer ? "hands.sparkles.fill" : "paperplane.fill")
                            Text(
                                store.saving
                                    ? "جارٍ النشر…"
                                    : kind == .prayer
                                        ? "نشر الدعاء"
                                        : "نشر الحالة"
                            )
                        }
                    }
                    .buttonStyle(AlSaadPrimaryButtonStyle())
                    .disabled(
                        store.saving ||
                            mediaLoading ||
                            (mediaData == nil && statusText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    )
                }
                .padding(20)
            }
            .background(Color(.systemGroupedBackground).ignoresSafeArea())
            .navigationTitle("إضافة حالة")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("إلغاء") { dismiss() }
                }
            }
            .onChange(of: selectedMedia) { _, item in
                Task { await loadSelectedMedia(item) }
            }
        }
        .environment(\.layoutDirection, .rightToLeft)
    }

    private var removeMediaButton: some View {
        Button {
            clearMedia()
        } label: {
            Image(systemName: "xmark")
                .font(.caption.bold())
                .foregroundStyle(.white)
                .frame(width: 30, height: 30)
                .background(.black.opacity(0.58), in: Circle())
        }
        .buttonStyle(.plain)
        .padding(10)
        .accessibilityLabel("إزالة الصورة أو الفيديو")
    }

    private func publish() async {
        localMessage = ""
        let success: Bool
        if let mediaData {
            success = await store.createMedia(
                kind: kind,
                body: statusText,
                mediaData: mediaData,
                filename: mediaFilename,
                mimeType: mediaMimeType
            )
        } else {
            success = await store.create(kind: kind, body: statusText)
        }
        if success { dismiss() }
    }

    private func loadSelectedMedia(_ item: PhotosPickerItem?) async {
        guard let item else {
            clearMedia()
            return
        }

        mediaLoading = true
        localMessage = ""
        defer { mediaLoading = false }

        do {
            guard let rawData = try await item.loadTransferable(type: Data.self), !rawData.isEmpty else {
                throw APIClientError.backend("تعذر قراءة الصورة أو الفيديو")
            }

            let type = item.supportedContentTypes.first {
                $0.conforms(to: .image) || $0.conforms(to: .movie)
            }

            if type?.conforms(to: .image) == true {
                guard
                    let image = UIImage(data: rawData),
                    let jpeg = image.jpegData(compressionQuality: 0.9)
                else {
                    throw APIClientError.backend("تعذر تجهيز الصورة")
                }
                guard jpeg.count <= 25 * 1024 * 1024 else {
                    throw APIClientError.backend("حجم الصورة يجب ألا يتجاوز 25 ميغابايت")
                }
                mediaData = jpeg
                mediaMimeType = "image/jpeg"
                mediaFilename = "story.jpg"
                mediaPreviewImage = image
                mediaIsVideo = false
                return
            }

            guard rawData.count <= 25 * 1024 * 1024 else {
                throw APIClientError.backend("حجم الفيديو يجب ألا يتجاوز 25 ميغابايت")
            }
            let preferredMime = type?.preferredMIMEType
            let mimeType: String
            switch preferredMime {
            case "video/mp4", "video/quicktime", "video/webm":
                mimeType = preferredMime ?? "video/mp4"
            default:
                mimeType = type?.conforms(to: .quickTimeMovie) == true
                    ? "video/quicktime"
                    : "video/mp4"
            }

            mediaData = rawData
            mediaMimeType = mimeType
            mediaFilename = "story.\(type?.preferredFilenameExtension ?? (mimeType == "video/quicktime" ? "mov" : "mp4"))"
            mediaPreviewImage = nil
            mediaIsVideo = true
        } catch {
            clearMedia(keepSelection: true)
            localMessage = error.localizedDescription
        }
    }

    private func clearMedia(keepSelection: Bool = false) {
        if !keepSelection { selectedMedia = nil }
        mediaData = nil
        mediaMimeType = ""
        mediaFilename = ""
        mediaPreviewImage = nil
        mediaIsVideo = false
    }
}

@MainActor
private struct MemberStatusViewer: View {
    let group: MemberStatusGroup
    @ObservedObject var store: MemberStatusStore

    @Environment(\.dismiss) private var dismiss
    @State private var selection = 0
    @State private var viewersResult: MemberStatusViewersResponse?
    @State private var viewersLoading = false
    @State private var showViewers = false

    var body: some View {
        ZStack {
            LinearGradient(
                colors: [AlSaadBrand.emeraldDeep, Color.black],
                startPoint: .top,
                endPoint: .bottom
            )
            .ignoresSafeArea()

            VStack(spacing: 12) {
                progressHeader
                authorHeader

                TabView(selection: $selection) {
                    ForEach(group.statuses.indices, id: \.self) { index in
                        statusPage(group.statuses[index])
                            .tag(index)
                    }
                }
                .tabViewStyle(.page(indexDisplayMode: .never))
            }
            .padding(.top, 14)
        }
        .environment(\.layoutDirection, .rightToLeft)
        .task(id: currentItem?.publicId) {
            if let item = currentItem {
                await store.markViewed(item)
            }
        }
        .onChange(of: selection) { _, _ in
            viewersResult = nil
        }
        .sheet(isPresented: $showViewers) {
            StoryViewersSheet(result: viewersResult)
        }
    }

    private var currentItem: MemberStatusItem? {
        guard group.statuses.indices.contains(selection) else { return nil }
        return group.statuses[selection]
    }

    private var progressHeader: some View {
        HStack(spacing: 4) {
            ForEach(group.statuses.indices, id: \.self) { index in
                Capsule()
                    .fill(index <= selection ? AlSaadBrand.gold : Color.white.opacity(0.28))
                    .frame(height: 3)
            }
        }
        .padding(.horizontal, 16)
    }

    private var authorHeader: some View {
        HStack(spacing: 10) {
            MemberAvatarView(publicId: group.author.publicId, size: 38)
                .overlay { Circle().stroke(AlSaadBrand.gold.opacity(0.8), lineWidth: 1.5) }
            VStack(alignment: .leading, spacing: 2) {
                Text(group.author.displayName)
                    .font(.headline)
                    .foregroundStyle(.white)
                if let currentItem {
                    Text(relativeTime(currentItem.createdDate))
                        .font(.caption)
                        .foregroundStyle(.white.opacity(0.65))
                }
            }
            Spacer()
            Button { dismiss() } label: {
                Image(systemName: "xmark")
                    .font(.headline)
                    .foregroundStyle(.white)
                    .frame(width: 36, height: 36)
                    .background(.black.opacity(0.25), in: Circle())
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, 16)
    }

    private func statusPage(_ item: MemberStatusItem) -> some View {
        ScrollView {
            VStack(spacing: 24) {
                Spacer(minLength: item.mediaKind == nil ? 100 : 18)

                if item.mediaKind != nil {
                    MemberStatusMediaContent(item: item, store: store)
                        .padding(.horizontal, 12)
                } else {
                    Image(systemName: item.kind == .prayer ? "hands.sparkles.fill" : "quote.opening")
                        .font(.system(size: 34, weight: .medium))
                        .foregroundStyle(AlSaadBrand.gold)
                }

                if !item.body.isEmpty {
                    Text(item.body)
                        .font(
                            .system(
                                size: item.mediaKind == nil
                                    ? (item.body.count < 120 ? 26 : 21)
                                    : (item.body.count < 120 ? 21 : 18),
                                weight: .semibold,
                                design: .rounded
                            )
                        )
                        .foregroundStyle(.white)
                        .multilineTextAlignment(.center)
                        .lineSpacing(7)
                        .padding(.horizontal, 28)
                }

                if item.kind == .prayer {
                    Text("آمين")
                        .font(.headline)
                        .foregroundStyle(AlSaadBrand.gold)
                        .padding(.horizontal, 22)
                        .padding(.vertical, 9)
                        .background(Color.white.opacity(0.08), in: Capsule())
                }

                if item.ownedByViewer {
                    HStack(spacing: 18) {
                        Button {
                            Task { await openViewers(item) }
                        } label: {
                            HStack(spacing: 7) {
                                if viewersLoading {
                                    ProgressView()
                                        .tint(AlSaadBrand.gold)
                                } else {
                                    Image(systemName: "eye.fill")
                                }
                                Text("\(viewersResult?.count ?? item.viewCount ?? 0) مشاهدة")
                            }
                            .foregroundStyle(AlSaadBrand.gold)
                        }
                        .buttonStyle(.plain)
                        .disabled(viewersLoading)

                        Button(role: .destructive) {
                            Task {
                                await store.remove(item)
                                dismiss()
                            }
                        } label: {
                            Label("حذف الحالة", systemImage: "trash")
                                .foregroundStyle(.white.opacity(0.82))
                        }
                        .buttonStyle(.plain)
                    }
                    .padding(.top, 28)
                }

                Spacer(minLength: 60)
            }
            .frame(maxWidth: .infinity)
        }
    }

    private func openViewers(_ item: MemberStatusItem) async {
        guard item.ownedByViewer, !viewersLoading else { return }
        viewersLoading = true
        defer { viewersLoading = false }
        viewersResult = await store.viewers(for: item)
        if viewersResult != nil {
            showViewers = true
        }
    }

    private func relativeTime(_ date: Date?) -> String {
        guard let date else { return "الآن" }
        let formatter = RelativeDateTimeFormatter()
        formatter.locale = Locale(identifier: "ar")
        formatter.unitsStyle = .short
        return formatter.localizedString(for: date, relativeTo: Date())
    }
}

@MainActor
private struct MemberStatusMediaContent: View {
    let item: MemberStatusItem
    @ObservedObject var store: MemberStatusStore

    @State private var image: UIImage?
    @State private var player: AVPlayer?
    @State private var temporaryURL: URL?
    @State private var loading = true
    @State private var message = ""

    var body: some View {
        Group {
            if loading {
                ProgressView("جارٍ تحميل الحالة…")
                    .tint(AlSaadBrand.gold)
                    .foregroundStyle(.white)
                    .frame(maxWidth: .infinity, minHeight: 250)
            } else if let image {
                Image(uiImage: image)
                    .resizable()
                    .scaledToFit()
                    .frame(maxWidth: .infinity, maxHeight: 560)
                    .background(Color.black)
                    .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
            } else if let player {
                VideoPlayer(player: player)
                    .frame(maxWidth: .infinity, minHeight: 360, maxHeight: 560)
                    .background(Color.black)
                    .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
            } else {
                VStack(spacing: 10) {
                    Image(systemName: "exclamationmark.triangle.fill")
                        .foregroundStyle(AlSaadBrand.gold)
                    Text(message.isEmpty ? "تعذر عرض الصورة أو الفيديو" : message)
                        .font(.footnote)
                        .foregroundStyle(.white.opacity(0.72))
                        .multilineTextAlignment(.center)
                }
                .frame(maxWidth: .infinity, minHeight: 220)
            }
        }
        .task(id: item.publicId) {
            await load()
        }
        .onDisappear {
            player?.pause()
            if let temporaryURL {
                try? FileManager.default.removeItem(at: temporaryURL)
            }
        }
    }

    private func load() async {
        loading = true
        message = ""
        image = nil
        player?.pause()
        player = nil
        if let temporaryURL {
            try? FileManager.default.removeItem(at: temporaryURL)
            self.temporaryURL = nil
        }

        do {
            let data = try await store.mediaData(for: item)
            switch item.mediaKind {
            case .image:
                guard let decoded = UIImage(data: data) else {
                    throw APIClientError.backend("صيغة الصورة غير مدعومة")
                }
                image = decoded
            case .video:
                let url = FileManager.default.temporaryDirectory
                    .appendingPathComponent("al-saad-story-\(item.publicId).mp4")
                try data.write(to: url, options: .atomic)
                temporaryURL = url
                player = AVPlayer(url: url)
            case .none:
                break
            }
        } catch {
            message = error.localizedDescription
        }
        loading = false
    }
}

private struct StoryViewersSheet: View {
    let result: MemberStatusViewersResponse?
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Group {
                if let result, !result.viewers.isEmpty {
                    List(result.viewers) { viewer in
                        HStack(spacing: 12) {
                            MemberAvatarView(publicId: viewer.publicId, size: 42)
                            VStack(alignment: .leading, spacing: 3) {
                                Text(viewer.displayName)
                                    .font(.headline)
                                Text(relativeTime(viewer.viewedDate))
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                } else {
                    ContentUnavailableView(
                        "لا توجد مشاهدات بعد",
                        systemImage: "eye.slash",
                        description: Text("ستظهر هنا أسماء الأعضاء الذين شاهدوا الحالة.")
                    )
                }
            }
            .navigationTitle("المشاهدات (\(result?.count ?? 0))")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("تم") { dismiss() }
                }
            }
        }
        .environment(\.layoutDirection, .rightToLeft)
    }

    private func relativeTime(_ date: Date?) -> String {
        guard let date else { return "الآن" }
        let formatter = RelativeDateTimeFormatter()
        formatter.locale = Locale(identifier: "ar")
        formatter.unitsStyle = .short
        return formatter.localizedString(for: date, relativeTo: Date())
    }
}
