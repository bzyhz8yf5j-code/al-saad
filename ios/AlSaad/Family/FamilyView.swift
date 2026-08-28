import SwiftUI

@MainActor
struct FamilyView: View {
    @StateObject private var store = FamilyStore()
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
                Section("دعوات سعد الأسرة") {
                    ForEach(store.invitations) { invitation in
                        VStack(alignment: .leading, spacing: 10) {
                            Text(invitation.family.name)
                                .font(.headline)
                            Text("دعوة من \(invitation.inviter.displayName)")
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                            HStack {
                                Button("قبول") {
                                    Task { await store.respond(invitation, accept: true) }
                                }
                                .buttonStyle(.borderedProminent)
                                Button("رفض", role: .destructive) {
                                    Task { await store.respond(invitation, accept: false) }
                                }
                                .buttonStyle(.bordered)
                            }
                        }
                        .padding(.vertical, 4)
                    }
                }
            }

            Section("مساحات الأسرة") {
                if store.families.isEmpty && !store.loading {
                    Text("لا توجد مساحة أسرة بعد. أنشئ مساحة خاصة أو اقبل دعوة للانضمام.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }

                ForEach(store.families) { family in
                    NavigationLink {
                        FamilyDetailView(familyPublicId: family.publicId)
                    } label: {
                        VStack(alignment: .leading, spacing: 6) {
                            HStack {
                                Text(family.name)
                                    .font(.headline)
                                Spacer()
                                Text(family.myRole == "OWNER" ? "المالك" : "عضو")
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                            }
                            if let description = family.description, !description.isEmpty {
                                Text(description)
                                    .font(.subheadline)
                                    .foregroundStyle(.secondary)
                                    .lineLimit(2)
                            }
                            HStack(spacing: 12) {
                                Label("\(family.memberCount) عضو", systemImage: "person.2")
                                if family.reminderEnabled {
                                    Label(family.reminderTime ?? "مفعّل", systemImage: "bell")
                                }
                            }
                            .font(.caption)
                            .foregroundStyle(.secondary)
                        }
                        .padding(.vertical, 4)
                    }
                }
            }

            if store.loading {
                HStack { Spacer(); ProgressView(); Spacer() }
            }
        }
        .navigationTitle("سعد الأسرة")
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button { showCreate = true } label: { Image(systemName: "plus") }
                    .accessibilityLabel("إنشاء مساحة أسرة")
            }
        }
        .task { await store.load() }
        .refreshable { await store.load() }
        .sheet(isPresented: $showCreate) {
            CreateFamilyView(store: store)
        }
    }
}

@MainActor
private struct CreateFamilyView: View {
    @ObservedObject var store: FamilyStore
    @Environment(\.dismiss) private var dismiss
    @State private var name = ""
    @State private var description = ""
    @State private var saving = false

    var body: some View {
        NavigationStack {
            Form {
                Section("مساحة الأسرة") {
                    TextField("اسم الأسرة", text: $name)
                        .textInputAutocapitalization(.never)
                    TextField("وصف اختياري", text: $description, axis: .vertical)
                        .lineLimit(3...6)
                }
                Section {
                    Text("المساحة خاصة بالأعضاء المقبولين فقط، وبحد أقصى 12 عضواً. يمكن لمالكها إدارة الورد اليومي والدعوات والتنبيه.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            .navigationTitle("مساحة أسرة جديدة")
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
