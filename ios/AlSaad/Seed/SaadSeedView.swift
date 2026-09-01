import SwiftUI

@MainActor
struct SaadSeedView: View {
    @StateObject private var store = SaadSeedStore()
    @State private var draft = SaadSeedDraft()
    @State private var section = 0

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            ScrollView {
                VStack(spacing: 16) {
                    hero
                    sectionPicker
                    statusMessages

                    if section == 0 {
                        submitCard
                        mySeeds
                    } else {
                        approvedSeeds
                    }
                }
                .padding(16)
                .padding(.bottom, 24)
            }
            .refreshable {
                await store.load()
            }
        }
        .navigationTitle("بذرة السعد")
        .navigationBarTitleDisplayMode(.inline)
        .task {
            if store.mine.isEmpty && store.approved.isEmpty {
                await store.load()
            }
        }
    }

    private var hero: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 5) {
                    Text("فكرتك قد تصبح أثراً")
                        .font(.title2.bold())
                        .foregroundStyle(.white)
                    Text("أرسل اقتراحاً واضحاً، وتابع حالته بعد المراجعة.")
                        .font(.subheadline)
                        .foregroundStyle(.white.opacity(0.76))
                }

                Spacer(minLength: 12)

                Image(systemName: "leaf.fill")
                    .font(.title2.weight(.semibold))
                    .foregroundStyle(AlSaadBrand.gold)
                    .frame(width: 52, height: 52)
                    .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 17, style: .continuous))
            }

            HStack(spacing: 8) {
                Label("3 أفكار / 24 ساعة", systemImage: "clock")
                Text("•")
                Label("منع التكرار 7 أيام", systemImage: "checkmark.shield")
            }
            .font(.caption.weight(.semibold))
            .foregroundStyle(.white.opacity(0.68))
        }
        .alSaadHero()
    }

    private var sectionPicker: some View {
        Picker("بذرة السعد", selection: $section) {
            Text("أرسل وتابع").tag(0)
            Text("أفكار معتمدة").tag(1)
        }
        .pickerStyle(.segmented)
    }

    @ViewBuilder
    private var statusMessages: some View {
        if store.loading {
            HStack(spacing: 10) {
                ProgressView()
                    .tint(AlSaadBrand.emerald)
                Text("جارٍ تحديث بذرة السعد…")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                Spacer()
            }
            .alSaadCard()
        }

        if !store.message.isEmpty {
            Label(store.message, systemImage: "checkmark.circle.fill")
                .font(.subheadline)
                .foregroundStyle(AlSaadBrand.emeraldDeep)
                .frame(maxWidth: .infinity, alignment: .leading)
                .alSaadCard()
        }

        if !store.errorMessage.isEmpty {
            Label(store.errorMessage, systemImage: "exclamationmark.triangle.fill")
                .font(.subheadline)
                .foregroundStyle(.red)
                .frame(maxWidth: .infinity, alignment: .leading)
                .alSaadCard()
        }
    }

    private var submitCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("أرسل بذرة جديدة")
                .font(.headline)
                .foregroundStyle(AlSaadBrand.ink)

            TextField("عنوان مختصر وواضح", text: $draft.title)
                .textInputAutocapitalization(.sentences)
                .padding(12)
                .background(.white.opacity(0.62), in: RoundedRectangle(cornerRadius: 14, style: .continuous))

            Picker("التصنيف", selection: $draft.category) {
                ForEach(SaadSeedCategory.allCases) { category in
                    Text(category.title).tag(category)
                }
            }
            .pickerStyle(.menu)
            .tint(AlSaadBrand.emeraldDeep)

            VStack(alignment: .leading, spacing: 6) {
                Text("تفاصيل الفكرة")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                TextEditor(text: $draft.idea)
                    .frame(minHeight: 130)
                    .scrollContentBackground(.hidden)
                    .padding(8)
                    .background(.white.opacity(0.62), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                Text("\(draft.idea.count) / 1000")
                    .font(.caption2.monospacedDigit())
                    .foregroundStyle(draft.idea.count > 1000 ? .red : .secondary)
                    .frame(maxWidth: .infinity, alignment: .trailing)
            }

            Button {
                Task {
                    if await store.submit(draft) {
                        draft = SaadSeedDraft()
                    }
                }
            } label: {
                HStack {
                    if store.submitting {
                        ProgressView()
                            .tint(.white)
                    } else {
                        Image(systemName: "paperplane.fill")
                    }
                    Text(store.submitting ? "جارٍ الإرسال…" : "أرسل الفكرة للمراجعة")
                        .fontWeight(.bold)
                }
                .frame(maxWidth: .infinity)
            }
            .buttonStyle(AlSaadPrimaryButtonStyle())
            .disabled(store.submitting)

            Text("تظهر الفكرة للمجتمع فقط بعد اعتمادها، ومن دون كشف اسم صاحبها في العرض العام.")
                .font(.caption)
                .foregroundStyle(.secondary)
                .lineSpacing(3)
        }
        .alSaadCard()
    }

    private var mySeeds: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("بذوري")
                .font(.headline)
                .foregroundStyle(AlSaadBrand.ink)

            if store.mine.isEmpty && !store.loading {
                Text("لم ترسل فكرة بعد. عندما ترسل بذرة ستظهر حالتها هنا.")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .alSaadCard()
            } else {
                ForEach(store.mine) { seed in
                    MySaadSeedCard(seed: seed)
                }
            }
        }
    }

    private var approvedSeeds: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("أفكار اعتمدها السعد")
                .font(.headline)
                .foregroundStyle(AlSaadBrand.ink)

            if store.approved.isEmpty && !store.loading {
                Text("لا توجد أفكار معتمدة منشورة حتى الآن.")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .alSaadCard()
            } else {
                ForEach(store.approved) { seed in
                    ApprovedSaadSeedCard(seed: seed)
                }
            }
        }
    }
}

private struct MySaadSeedCard: View {
    let seed: SaadSeedRecord

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(seed.title)
                        .font(.headline)
                        .foregroundStyle(AlSaadBrand.ink)
                    Text(seed.category.title)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                SaadSeedStatusBadge(status: seed.status)
            }

            Text(seed.idea)
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .lineSpacing(3)

            if let note = seed.moderatorNote, !note.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                Label(note, systemImage: "text.bubble.fill")
                    .font(.caption)
                    .foregroundStyle(AlSaadBrand.emeraldDeep)
            }
        }
        .alSaadCard()
    }
}

private struct ApprovedSaadSeedCard: View {
    let seed: ApprovedSaadSeed

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text(seed.title)
                    .font(.headline)
                    .foregroundStyle(AlSaadBrand.ink)
                Spacer()
                Text(seed.category.title)
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AlSaadBrand.emeraldDeep)
            }

            Text(seed.idea)
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .lineSpacing(3)

            Label(seed.contributorLabel, systemImage: "person.crop.circle.badge.checkmark")
                .font(.caption)
                .foregroundStyle(AlSaadBrand.emerald)
        }
        .alSaadCard()
    }
}

private struct SaadSeedStatusBadge: View {
    let status: SaadSeedStatus

    private var tint: Color {
        switch status {
        case .submitted: .orange
        case .approved: AlSaadBrand.emerald
        case .rejected: .secondary
        }
    }

    var body: some View {
        Text(status.title)
            .font(.caption2.weight(.bold))
            .foregroundStyle(tint)
            .padding(.horizontal, 9)
            .padding(.vertical, 5)
            .background(tint.opacity(0.12), in: Capsule())
    }
}
