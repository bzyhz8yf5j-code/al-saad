import SwiftUI

struct MushafView: View {
    private struct Section: Identifiable, Equatable {
        let surahNumber: Int
        let ayahs: [QuranPageAyah]
        var id: Int { surahNumber }
        var startsAtFirstAyah: Bool { ayahs.first?.ayahNumber == 1 }

        static func == (lhs: Section, rhs: Section) -> Bool {
            lhs.surahNumber == rhs.surahNumber
        }
    }

    @StateObject private var store = MushafStore()
    @State private var showJump = false
    @State private var jumpValue = ""

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            if store.loading && store.ayahs.isEmpty {
                ProgressView("جارٍ فتح المصحف…")
                    .tint(AlSaadBrand.gold)
            } else {
                ScrollView {
                    VStack(spacing: 14) {
                        readerHeader
                        mushafSheet
                        pageControls

                        if !store.message.isEmpty {
                            Text(store.message)
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                                .frame(maxWidth: .infinity, alignment: .center)
                        }
                    }
                    .padding(16)
                    .padding(.bottom, 24)
                }
            }
        }
        .navigationTitle("المصحف")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button {
                    jumpValue = String(store.pageNumber)
                    showJump = true
                } label: {
                    Image(systemName: "number.square")
                }
                .accessibilityLabel("الانتقال إلى صفحة")
            }
        }
        .alert("الانتقال إلى صفحة", isPresented: $showJump) {
            TextField("1 - 604", text: $jumpValue)
                .keyboardType(.numberPad)
            Button("انتقال") {
                if let page = Int(jumpValue), (1...604).contains(page) {
                    Task { await store.go(to: page) }
                } else {
                    store.message = "رقم الصفحة يجب أن يكون بين 1 و604."
                }
            }
            Button("إلغاء", role: .cancel) {}
        } message: {
            Text("اكتب رقم صفحة المصحف.")
        }
        .task {
            if store.ayahs.isEmpty {
                await store.loadInitial()
            }
        }
    }

    private var readerHeader: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 3) {
                Text("المصحف الكامل")
                    .font(.caption.bold())
                    .foregroundStyle(AlSaadBrand.gold)
                Text("الصفحة \(store.pageNumber) من 604")
                    .font(.headline)
                    .foregroundStyle(.white)
            }
            Spacer()
            if store.progress?.pageNumber == store.pageNumber {
                Label("موضعك", systemImage: "bookmark.fill")
                    .font(.caption.bold())
                    .foregroundStyle(AlSaadBrand.gold)
            }
        }
        .alSaadHero()
    }

    private var mushafSheet: some View {
        VStack(spacing: 18) {
            ForEach(sections) { section in
                VStack(spacing: 12) {
                    if section == sections.first || section.startsAtFirstAyah {
                        HStack(spacing: 10) {
                            Text("۞")
                            Rectangle().frame(height: 1).opacity(0.18)
                            Text("سورة \(store.surahName(section.surahNumber))")
                                .font(.headline.bold())
                                .fixedSize()
                            Rectangle().frame(height: 1).opacity(0.18)
                            Text("۞")
                        }
                        .foregroundStyle(AlSaadBrand.emeraldDeep)
                    }

                    if section.startsAtFirstAyah && store.hasBismillah(section.surahNumber) && section.surahNumber != 1 {
                        Text("بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ")
                            .font(.system(size: 23, weight: .medium, design: .serif))
                            .foregroundStyle(AlSaadBrand.ink)
                            .multilineTextAlignment(.center)
                    }

                    Text(continuousText(section.ayahs))
                        .font(.system(size: 27, weight: .regular, design: .serif))
                        .foregroundStyle(Color(red: 0.07, green: 0.11, blue: 0.10))
                        .multilineTextAlignment(.center)
                        .lineSpacing(12)
                        .environment(\.layoutDirection, .rightToLeft)
                        .frame(maxWidth: .infinity)
                }
            }

            Divider()
                .opacity(0.35)

            HStack {
                Text(store.ayahs.first.map { "سورة \(store.surahName($0.surahNumber))" } ?? "")
                Spacer()
                Text("﴿ \(store.pageNumber) ﴾")
                    .font(.headline.monospacedDigit())
                    .foregroundStyle(AlSaadBrand.gold)
                Spacer()
                Text(store.ayahs.last.map { "الجزء \($0.juzNumber)" } ?? "")
            }
            .font(.caption)
            .foregroundStyle(.secondary)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 28)
        .background(
            LinearGradient(
                colors: [Color(red: 1.0, green: 0.992, blue: 0.955), Color(red: 0.985, green: 0.972, blue: 0.91)],
                startPoint: .top,
                endPoint: .bottom
            ),
            in: RoundedRectangle(cornerRadius: 24, style: .continuous)
        )
        .overlay {
            RoundedRectangle(cornerRadius: 24, style: .continuous)
                .stroke(AlSaadBrand.gold.opacity(0.32), lineWidth: 1)
        }
        .shadow(color: AlSaadBrand.emeraldDeep.opacity(0.10), radius: 22, y: 12)
        .gesture(
            DragGesture(minimumDistance: 30)
                .onEnded { value in
                    guard abs(value.translation.width) > abs(value.translation.height) else { return }
                    if value.translation.width < -75 {
                        Task { await store.nextPage() }
                    } else if value.translation.width > 75 {
                        Task { await store.previousPage() }
                    }
                }
        )
        .animation(.easeInOut(duration: 0.18), value: store.pageNumber)
    }

    private var pageControls: some View {
        VStack(spacing: 10) {
            HStack(spacing: 10) {
                Button {
                    Task { await store.previousPage() }
                } label: {
                    Label("السابقة", systemImage: "chevron.right")
                }
                .buttonStyle(.bordered)
                .disabled(store.pageNumber <= 1 || store.loading)

                Button {
                    Task { await store.saveCurrentPage() }
                } label: {
                    Label(store.saving ? "جارٍ الحفظ…" : "حفظ الموضع", systemImage: "bookmark.fill")
                }
                .buttonStyle(.borderedProminent)
                .tint(AlSaadBrand.emerald)
                .disabled(store.saving || store.ayahs.isEmpty)

                Button {
                    Task { await store.nextPage() }
                } label: {
                    Label("التالية", systemImage: "chevron.left")
                }
                .buttonStyle(.bordered)
                .disabled(store.pageNumber >= 604 || store.loading)
            }

            Text("يمكنك سحب الصفحة يمينًا أو يسارًا، أو استخدام الأزرار.")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
    }

    private var sections: [Section] {
        var order: [Int] = []
        var values: [Int: [QuranPageAyah]] = [:]
        for ayah in store.ayahs {
            if values[ayah.surahNumber] == nil { order.append(ayah.surahNumber) }
            values[ayah.surahNumber, default: []].append(ayah)
        }
        return order.compactMap { number in
            guard let ayahs = values[number] else { return nil }
            return Section(surahNumber: number, ayahs: ayahs)
        }
    }

    private func continuousText(_ ayahs: [QuranPageAyah]) -> String {
        ayahs.map { "\($0.uthmaniText) ﴿\($0.ayahNumber)﴾" }.joined(separator: " ")
    }
}
