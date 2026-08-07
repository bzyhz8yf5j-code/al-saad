import SwiftUI

@MainActor
struct GroupDetailView: View {
    let groupPublicId: String

    @State private var group: MemberGroupDetail?
    @State private var loading = true
    @State private var message = ""
    @State private var reportTarget: ReportTarget?

    var body: some View {
        Group {
            if loading {
                ProgressView("جارٍ تحميل المجموعة…")
            } else if let group {
                List {
                    Section {
                        VStack(alignment: .leading, spacing: 7) {
                            Text(group.name)
                                .font(.title3.bold())
                            if let description = group.description, !description.isEmpty {
                                Text(description)
                                    .foregroundStyle(.secondary)
                            }
                            Text("دورك: \(roleLabel(group.myRole)) • \(group.members.count) عضو")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                        .padding(.vertical, 5)
                    }

                    if !message.isEmpty {
                        Section {
                            Text(message)
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                        }
                    }

                    Section("الأعضاء") {
                        ForEach(group.members) { member in
                            NavigationLink {
                                MemberProfileView(publicId: member.publicId)
                            } label: {
                                HStack(spacing: 12) {
                                    MemberAvatarView(publicId: member.publicId, size: 42)
                                    VStack(alignment: .leading, spacing: 3) {
                                        Text(member.displayName)
                                            .font(.headline)
                                        Text(roleLabel(member.role))
                                            .font(.caption)
                                            .foregroundStyle(.secondary)
                                    }
                                    Spacer()
                                }
                            }
                        }
                    }
                }
                .toolbar {
                    if canManage(group) {
                        ToolbarItem(placement: .topBarTrailing) {
                            NavigationLink {
                                InviteMemberToGroupView(group: group)
                            } label: {
                                Image(systemName: "person.badge.plus")
                            }
                            .accessibilityLabel("دعوة عضو")
                        }
                    }
                    ToolbarItem(placement: .topBarTrailing) {
                        Menu {
                            Button(role: .destructive) {
                                reportTarget = .group(publicId: group.publicId, name: group.name)
                            } label: {
                                Label("إبلاغ عن المجموعة", systemImage: "exclamationmark.bubble")
                            }
                        } label: {
                            Image(systemName: "ellipsis.circle")
                        }
                    }
                }
            } else {
                ContentUnavailableView(
                    "المجموعة غير متاحة",
                    systemImage: "person.3.sequence",
                    description: Text(message.isEmpty ? "تعذر تحميل بيانات المجموعة." : message)
                )
            }
        }
        .navigationTitle("المجموعة")
        .navigationBarTitleDisplayMode(.inline)
        .task { await load() }
        .refreshable { await load() }
        .sheet(item: $reportTarget) { target in
            ReportSheet(target: target)
        }
    }

    private func load() async {
        loading = true
        defer { loading = false }
        do {
            group = try await APIClient.shared.memberGroup(publicId: groupPublicId)
            message = ""
        } catch {
            group = nil
            message = error.localizedDescription
        }
    }

    private func canManage(_ group: MemberGroupDetail) -> Bool {
        group.myRole == "OWNER" || group.myRole == "MODERATOR"
    }

    private func roleLabel(_ role: String) -> String {
        switch role {
        case "OWNER": "المالك"
        case "MODERATOR": "مشرف"
        default: "عضو"
        }
    }
}

@MainActor
private struct InviteMemberToGroupView: View {
    let group: MemberGroupDetail

    @State private var query = ""
    @State private var results: [MemberSearchResult] = []
    @State private var loading = false
    @State private var message = ""
    @State private var invitationMessage = ""

    var body: some View {
        List {
            Section {
                TextField("رسالة اختيارية مع الدعوة", text: $invitationMessage, axis: .vertical)
                    .lineLimit(2...4)
            }

            if !message.isEmpty {
                Section {
                    Text(message)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }

            Section("نتائج البحث") {
                ForEach(results) { member in
                    HStack(spacing: 12) {
                        MemberAvatarView(publicId: member.publicId, size: 42)
                        VStack(alignment: .leading, spacing: 3) {
                            Text(member.displayName)
                                .font(.headline)
                            if let city = member.city, !city.isEmpty {
                                Text(city)
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                        }
                        Spacer()
                        Button("دعوة") {
                            Task { await invite(member) }
                        }
                        .buttonStyle(.borderedProminent)
                        .disabled(!member.canInviteToGroup)
                    }
                }
            }

            if loading {
                HStack {
                    Spacer()
                    ProgressView()
                    Spacer()
                }
            }
        }
        .navigationTitle("دعوة إلى \(group.name)")
        .navigationBarTitleDisplayMode(.inline)
        .searchable(text: $query, prompt: "ابحث عن عضو")
        .task(id: query) {
            try? await Task.sleep(nanoseconds: 350_000_000)
            guard !Task.isCancelled else { return }
            await search()
        }
    }

    private func search() async {
        let clean = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard clean.count >= 2 else {
            results = []
            return
        }
        loading = true
        defer { loading = false }
        do {
            let page = try await APIClient.shared.searchMembers(query: clean, limit: 30)
            let existing = Set(group.members.map(\.publicId))
            results = page.results.filter { !existing.contains($0.publicId) }
            message = ""
        } catch {
            message = error.localizedDescription
        }
    }

    private func invite(_ member: MemberSearchResult) async {
        do {
            _ = try await APIClient.shared.inviteMemberToGroup(
                groupPublicId: group.publicId,
                memberPublicId: member.publicId,
                message: invitationMessage
            )
            results.removeAll { $0.publicId == member.publicId }
            message = "تم إرسال الدعوة إلى \(member.displayName)."
        } catch {
            message = error.localizedDescription
        }
    }
}
