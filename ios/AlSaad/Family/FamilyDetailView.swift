import SwiftUI

@MainActor
struct FamilyDetailView: View {
    @StateObject private var store: FamilyDetailStore
    @StateObject private var directory = MemberDirectoryStore()
    @State private var wirdTitle = ""
    @State private var wirdBody = ""
    @State private var reminderEnabled = false
    @State private var reminderTime = "20:00"
    @State private var savingWird = false
    @State private var savingReminder = false

    init(familyPublicId: String) {
        _store = StateObject(wrappedValue: FamilyDetailStore(familyPublicId: familyPublicId))
    }

    var body: some View {
        List {
            if !store.message.isEmpty {
                Section {
                    Text(store.message)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }

            if let detail = store.detail {
                Section("عن المساحة") {
                    LabeledContent("الدور", value: detail.myRole == "OWNER" ? "المالك" : "عضو")
                    LabeledContent("الأعضاء", value: "\(detail.members.count) / \(detail.memberLimit)")
                    if let description = detail.description, !description.isEmpty {
                        Text(description)
                            .foregroundStyle(.secondary)
                    }
                }

                Section("ورد الأسرة اليومي") {
                    if let wird = detail.todayWird {
                        VStack(alignment: .leading, spacing: 8) {
                            Text(wird.title)
                                .font(.headline)
                            Text(wird.body)
                                .font(.body)
                            Label("أنجزه \(wird.completionCount) من أفراد الأسرة", systemImage: "checkmark.circle")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                        if !wird.completedByViewer {
                            Button("أتممت الورد اليوم") {
                                Task { await store.completeTodayWird() }
                            }
                            .buttonStyle(.borderedProminent)
                        } else {
                            Label("تم تسجيل وردك اليوم", systemImage: "checkmark.seal.fill")
                                .foregroundStyle(.green)
                        }
                    } else {
                        Text("لم يضع مالك الأسرة ورداً لليوم بعد.")
                            .foregroundStyle(.secondary)
                    }
                }

                Section("أفراد الأسرة") {
                    ForEach(detail.members) { member in
                        HStack(spacing: 12) {
                            if let publicId = member.publicId {
                                MemberAvatarView(publicId: publicId, size: 38)
                            } else {
                                Image(systemName: "person.crop.circle")
                                    .font(.title2)
                                    .foregroundStyle(.secondary)
                            }
                            VStack(alignment: .leading, spacing: 3) {
                                Text(member.displayName)
                                Text(member.role == "OWNER" ? "المالك" : "عضو")
                                    .font(.caption2)
                                    .foregroundStyle(.secondary)
                            }
                            Spacer()
                            Image(systemName: member.completedToday ? "checkmark.circle.fill" : "circle")
                                .foregroundStyle(member.completedToday ? Color.green : Color.gray)
                                .accessibilityLabel(member.completedToday ? "أتم الورد" : "لم يتم الورد بعد")
                        }
                    }
                }

                if detail.myRole == "OWNER" {
                    ownerWirdSection
                    ownerInvitationSection
                    ownerReminderSection
                }
            } else if store.loading {
                Section { HStack { Spacer(); ProgressView(); Spacer() } }
            }
        }
        .navigationTitle(store.detail?.name ?? "سعد الأسرة")
        .navigationBarTitleDisplayMode(.inline)
        .task {
            await store.load()
            applyDetailValues()
        }
        .refreshable {
            await store.load()
            applyDetailValues()
        }
    }

    private var ownerWirdSection: some View {
        Section("إدارة ورد اليوم") {
            TextField("عنوان الورد", text: $wirdTitle)
            TextField("نص الورد أو التوجيه", text: $wirdBody, axis: .vertical)
                .lineLimit(3...7)
            Button(savingWird ? "جارٍ الحفظ…" : "حفظ ورد اليوم") {
                Task {
                    savingWird = true
                    _ = await store.setTodayWird(title: wirdTitle, body: wirdBody)
                    savingWird = false
                    applyDetailValues()
                }
            }
            .disabled(
                savingWird ||
                wirdTitle.trimmingCharacters(in: .whitespacesAndNewlines).count < 2 ||
                wirdBody.trimmingCharacters(in: .whitespacesAndNewlines).count < 2
            )
        }
    }

    private var ownerInvitationSection: some View {
        Section("دعوة عضو") {
            HStack {
                TextField("ابحث بالاسم", text: $directory.query)
                    .textInputAutocapitalization(.never)
                    .onSubmit { Task { await directory.search() } }
                Button("بحث") { Task { await directory.search() } }
                    .disabled(directory.query.trimmingCharacters(in: .whitespacesAndNewlines).count < 2)
            }

            if directory.loading {
                ProgressView()
            }
            if !directory.message.isEmpty {
                Text(directory.message)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            ForEach(directory.results.prefix(8)) { member in
                HStack(spacing: 10) {
                    MemberAvatarView(publicId: member.publicId, size: 36)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(member.displayName)
                        if let city = member.city {
                            Text(city)
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }
                    }
                    Spacer()
                    Button("دعوة") {
                        Task { await store.invite(member: member) }
                    }
                    .buttonStyle(.bordered)
                    .disabled(!member.canInviteToGroup)
                }
            }
            Text("يحترم السعد إعدادات الدعوات والحظر؛ القرار النهائي يبقى لدى الخادم.")
                .font(.caption2)
                .foregroundStyle(.secondary)
        }
    }

    private var ownerReminderSection: some View {
        Section("تنبيه الأسرة") {
            Toggle("تفعيل تذكير الورد", isOn: $reminderEnabled)
            if reminderEnabled {
                TextField("الوقت بصيغة HH:mm", text: $reminderTime)
                    .keyboardType(.numbersAndPunctuation)
            }
            Button(savingReminder ? "جارٍ الحفظ…" : "حفظ التنبيه") {
                Task {
                    savingReminder = true
                    let ok = await store.updateReminder(enabled: reminderEnabled, time: reminderTime)
                    savingReminder = false
                    if ok { applyDetailValues() }
                }
            }
            .disabled(savingReminder)
        }
    }

    private func applyDetailValues() {
        guard let detail = store.detail else { return }
        reminderEnabled = detail.reminderEnabled
        reminderTime = detail.reminderTime ?? "20:00"
        if let wird = detail.todayWird {
            wirdTitle = wird.title
            wirdBody = wird.body
        }
    }
}
