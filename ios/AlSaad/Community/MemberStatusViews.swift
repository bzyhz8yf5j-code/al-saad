import Foundation
import SwiftUI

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
            MemberStatusViewer(
                group: group,
                ownedByViewer: group.statuses.first?.ownedByViewer == true,
                store: store
            )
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

    var body: some View {
        NavigationStack {
            VStack(spacing: 18) {
                Picker("نوع الحالة", selection: $kind) {
                    Text("نشر").tag(MemberStatusKind.post)
                    Text("دعاء").tag(MemberStatusKind.prayer)
                }
                .pickerStyle(.segmented)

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
                        .frame(minHeight: 180)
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

                if !store.message.isEmpty {
                    Text(store.message)
                        .font(.footnote)
                        .foregroundStyle(AlSaadBrand.danger)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }

                Button {
                    Task {
                        if await store.create(kind: kind, body: statusText) {
                            dismiss()
                        }
                    }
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
                .disabled(store.saving || statusText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)

                Spacer()
            }
            .padding(20)
            .background(Color(.systemGroupedBackground).ignoresSafeArea())
            .navigationTitle("إضافة حالة")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("إلغاء") { dismiss() }
                }
            }
        }
        .environment(\.layoutDirection, .rightToLeft)
    }
}

@MainActor
private struct MemberStatusViewer: View {
    let group: MemberStatusGroup
    let ownedByViewer: Bool
    @ObservedObject var store: MemberStatusStore

    @Environment(\.dismiss) private var dismiss
    @State private var selection = 0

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
                if group.statuses.indices.contains(selection) {
                    Text(relativeTime(group.statuses[selection].createdDate))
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
                Spacer(minLength: 100)
                Image(systemName: item.kind == .prayer ? "hands.sparkles.fill" : "quote.opening")
                    .font(.system(size: 34, weight: .medium))
                    .foregroundStyle(AlSaadBrand.gold)

                Text(item.body)
                    .font(.system(size: item.body.count < 120 ? 26 : 21, weight: .semibold, design: .rounded))
                    .foregroundStyle(.white)
                    .multilineTextAlignment(.center)
                    .lineSpacing(7)
                    .padding(.horizontal, 28)

                if item.kind == .prayer {
                    Text("آمين")
                        .font(.headline)
                        .foregroundStyle(AlSaadBrand.gold)
                        .padding(.horizontal, 22)
                        .padding(.vertical, 9)
                        .background(Color.white.opacity(0.08), in: Capsule())
                }

                if ownedByViewer {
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
                    .padding(.top, 40)
                }
                Spacer(minLength: 60)
            }
            .frame(maxWidth: .infinity)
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
