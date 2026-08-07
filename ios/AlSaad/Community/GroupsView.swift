import SwiftUI

@MainActor
struct GroupsView: View {
    @StateObject private var store = GroupsStore()
    @State private var showCreate = false

    var body: some View {
        List {
            if !store.message.isEmpty {
                Section {
                    Text(store.message)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }

            if !store.invitations.isEmpty {
                Section("دعوات المجموعات") {
                    ForEach(store.invitations) { invitation in
                        VStack(alignment: .leading, spacing: 10) {
                            HStack(spacing: 12) {
                                MemberAvatarView(publicId: invitation.inviter.publicId, size: 42)
                                VStack(alignment: .leading, spacing: 3) {
                                    Text(invitation.group.name)
                                        .font(.headline)
                                    Text("دعوة من \(invitation.inviter.displayName)")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                                Spacer()
                                Text("\(invitation.group.memberCount) عضو")
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                            }

                            if let text = invitation.message, !text.isEmpty {
                                Text(text)
                                    .font(.subheadline)
                                    .foregroundStyle(.secondary)
                            }

                            HStack {
                                Button("قبول") {
                                    Task { await store.accept(invitation) }
                                }
                                .buttonStyle(.borderedProminent)

                                Button("رفض", role: .destructive) {
                                    Task { await store.decline(invitation) }
                                }
                                .buttonStyle(.bordered)
                            }
                        }
                        .padding(.vertical, 5)
                    }
                }
            }

            Section("مجموعاتي") {
                if store.groups.isEmpty && !store.loading {
                    Text("لا توجد مجموعات بعد. أنشئ مجموعة أو اقبل دعوة للانضمام.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }

                ForEach(store.groups) { group in
                    NavigationLink {
                        GroupDetailView(groupPublicId: group.publicId)
                    } label: {
                        VStack(alignment: .leading, spacing: 5) {
                            HStack {
                                Text(group.name)
                                    .font(.headline)
                                Spacer()
                                Text(roleLabel(group.myRole))
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                            }
                            if let description = group.description, !description.isEmpty {
                                Text(description)
                                    .font(.subheadline)
                                    .foregroundStyle(.secondary)
                                    .lineLimit(2)
                            }
                            Text("\(group.memberCount) عضو")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                        .padding(.vertical, 4)
                    }
                }
            }

            if store.loading {
                HStack {
                    Spacer()
                    ProgressView()
                    Spacer()
                }
            }
        }
        .navigationTitle("المجموعات")
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button {
                    showCreate = true
                } label: {
                    Image(systemName: "plus")
                }
                .accessibilityLabel("إنشاء مجموعة")
            }
        }
        .task { await store.load() }
        .refreshable { await store.load() }
        .sheet(isPresented: $showCreate) {
            CreateGroupView(store: store)
        }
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
private struct CreateGroupView: View {
    @ObservedObject var store: GroupsStore
    @Environment(\.dismiss) private var dismiss
    @State private var name = ""
    @State private var description = ""
    @State private var saving = false

    var body: some View {
        NavigationStack {
            Form {
                Section("المجموعة") {
                    TextField("اسم المجموعة", text: $name)
                    TextField("وصف اختياري", text: $description, axis: .vertical)
                        .lineLimit(3...6)
                }

                Section {
                    Text("المجموعات خاصة بالأعضاء، والانضمام إليها يتم بالدعوات وفق إعدادات الخصوصية والحظر.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            .navigationTitle("مجموعة جديدة")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("إلغاء") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(saving ? "جارٍ الحفظ…" : "إنشاء") {
                        Task {
                            saving = true
                            let ok = await store.create(name: name, description: description)
                            saving = false
                            if ok { dismiss() }
                        }
                    }
                    .disabled(saving || name.trimmingCharacters(in: .whitespacesAndNewlines).count < 2)
                }
            }
        }
    }
}
