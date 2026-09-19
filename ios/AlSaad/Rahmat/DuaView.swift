import SwiftUI

@MainActor
struct DuaView: View {
    @StateObject private var store = DuaStore()
    @State private var section = 0
    @State private var bodyText = ""
    @State private var category: DuaCategory = .general
    @State private var visibility: DuaVisibility = .members
    @State private var isAnonymous = true
    @State private var saving = false

    var body: some View {
        List {
            Section {
                Picker("الدعاء", selection: $section) {
                    Text("سحابة الدعاء").tag(0)
                    Text("أضف دعاء").tag(1)
                    Text("دعواتي").tag(2)
                }
                .pickerStyle(.segmented)
            }

            if !store.message.isEmpty {
                Section {
                    Text(store.message)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }

            switch section {
            case 0:
                feedSection
            case 1:
                createSection
            default:
                mineSection
            }

            if store.loading {
                Section {
                    HStack {
                        Spacer()
                        ProgressView()
                        Spacer()
                    }
                }
            }
        }
        .navigationTitle("الدعاء")
        .navigationBarTitleDisplayMode(.inline)
        .task { await store.load() }
        .refreshable { await store.load() }
    }

    @ViewBuilder
    private var feedSection: some View {
        if store.feed.isEmpty && !store.loading {
            Section {
                ContentUnavailableView(
                    "لا توجد طلبات دعاء الآن",
                    systemImage: "hands.sparkles",
                    description: Text("عندما يشارك الأعضاء طلبات عامة ستظهر هنا.")
                )
            }
        } else {
            Section("سحابة الدعاء") {
                ForEach(store.feed) { request in
                    DuaFeedCard(request: request, store: store)
                }
            }
        }
    }

    private var createSection: some View {
        Section("طلب جديد") {
            TextField(
                "اكتب طلب الدعاء",
                text: $bodyText,
                axis: .vertical
            )
            .lineLimit(4...8)

            Picker("التصنيف", selection: $category) {
                ForEach(DuaCategory.allCases) { item in
                    Text(item.title).tag(item)
                }
            }

            Picker("الخصوصية", selection: $visibility) {
                ForEach(DuaVisibility.allCases) { item in
                    Text(item.title).tag(item)
                }
            }

            if visibility == .members {
                Toggle("إخفاء اسمي — فاعل خير", isOn: $isAnonymous)
            } else {
                Text("هذا الدعاء خاص بك ولا يظهر في السحابة.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }

            Button(saving ? "جارٍ الحفظ…" : visibility == .privateOnly ? "حفظ الدعاء" : "نشر طلب الدعاء") {
                Task {
                    saving = true
                    let ok = await store.create(
                        body: bodyText,
                        category: category,
                        visibility: visibility,
                        isAnonymous: isAnonymous
                    )
                    saving = false
                    if ok {
                        bodyText = ""
                        section = visibility == .privateOnly ? 2 : 0
                    }
                }
            }
            .buttonStyle(.borderedProminent)
            .disabled(
                saving ||
                bodyText.trimmingCharacters(in: .whitespacesAndNewlines).count < 5
            )
        }
    }

    @ViewBuilder
    private var mineSection: some View {
        if store.mine.isEmpty && !store.loading {
            Section {
                ContentUnavailableView(
                    "لا توجد دعوات محفوظة",
                    systemImage: "heart.text.square",
                    description: Text("أضف دعاءً عاماً أو خاصاً وسيظهر هنا.")
                )
            }
        } else {
            Section("دعواتي") {
                ForEach(store.mine) { request in
                    VStack(alignment: .leading, spacing: 10) {
                        HStack {
                            Text(request.category.title)
                                .font(.caption.weight(.semibold))
                                .foregroundStyle(AlSaadBrand.emerald)
                            Spacer()
                            Text(statusLabel(request.status))
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }

                        Text(request.body)
                            .font(.body)
                            .lineSpacing(4)

                        HStack {
                            Label("\(request.prayerCount)", systemImage: "hands.sparkles")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                            Spacer()
                            Text(request.visibility == .privateOnly ? "خاص" : "ظاهر للأعضاء")
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }

                        Menu("إدارة الدعاء") {
                            if request.status != "OPEN" {
                                Button("إعادة فتحه") {
                                    Task { await store.updateStatus(request, status: "OPEN") }
                                }
                            }
                            if request.status != "ANSWERED" {
                                Button("استُجيب بحمد الله") {
                                    Task { await store.updateStatus(request, status: "ANSWERED") }
                                }
                            }
                            if request.status != "CLOSED" {
                                Button("إغلاق الطلب") {
                                    Task { await store.updateStatus(request, status: "CLOSED") }
                                }
                            }
                        }
                        .buttonStyle(.bordered)
                    }
                    .padding(.vertical, 5)
                }
            }
        }
    }

    private func statusLabel(_ status: String) -> String {
        switch status {
        case "ANSWERED": "استُجيب بحمد الله"
        case "CLOSED": "مغلق"
        case "REMOVED": "قيد الإشراف"
        default: "مفتوح للدعاء"
        }
    }
}

@MainActor
private struct DuaFeedCard: View {
    let request: DuaRequest
    @ObservedObject var store: DuaStore

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(request.author.displayName)
                        .font(.headline)
                    Text(request.category.title)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                if request.status == "ANSWERED" {
                    Label("استُجيب", systemImage: "checkmark.seal.fill")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(AlSaadBrand.gold)
                }
            }

            Text(request.body)
                .font(.body)
                .lineSpacing(4)

            HStack {
                Label("\(request.prayerCount) دعوة", systemImage: "hands.sparkles")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                Spacer()
                if request.ownedByViewer {
                    Text("دعاؤك")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                } else if request.prayed {
                    Label("دعوت له", systemImage: "checkmark.circle.fill")
                        .font(.caption)
                        .foregroundStyle(.green)
                } else {
                    Button("ادعُ له") {
                        Task { await store.pray(request) }
                    }
                    .buttonStyle(.borderedProminent)
                }
            }
        }
        .padding(.vertical, 5)
    }
}
