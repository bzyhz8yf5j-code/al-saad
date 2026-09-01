import Combine
import Foundation

@MainActor
final class MushafStore: ObservableObject {
    @Published private(set) var pageNumber = 1
    @Published private(set) var ayahs: [QuranPageAyah] = []
    @Published private(set) var surahs: [Int: QuranSurahInfo] = [:]
    @Published private(set) var progress: QuranReadingProgress?
    @Published private(set) var loading = false
    @Published private(set) var saving = false
    @Published var message = ""

    private let api: APIClient
    private var loadedSurahs = false

    init(api: APIClient = .shared) {
        self.api = api
    }

    func loadInitial() async {
        guard !loading else { return }
        loading = true
        message = ""
        defer { loading = false }

        do {
            async let surahList = api.quranSurahs()
            async let currentProgress = api.quranReadingProgress()
            let (list, savedProgress) = try await (surahList, currentProgress)
            surahs = Dictionary(uniqueKeysWithValues: list.map { ($0.surahNumber, $0) })
            loadedSurahs = true
            progress = savedProgress
            pageNumber = min(max(savedProgress?.pageNumber ?? 1, 1), 604)
            ayahs = try await api.quranPage(pageNumber)
            if ayahs.isEmpty { message = "تعذر تحميل صفحة المصحف الحالية." }
        } catch {
            message = error.localizedDescription
        }
    }

    func go(to requestedPage: Int) async {
        let safePage = min(max(requestedPage, 1), 604)
        guard safePage != pageNumber || ayahs.isEmpty else { return }
        guard !loading else { return }
        loading = true
        message = ""
        defer { loading = false }

        do {
            if !loadedSurahs {
                let list = try await api.quranSurahs()
                surahs = Dictionary(uniqueKeysWithValues: list.map { ($0.surahNumber, $0) })
                loadedSurahs = true
            }
            let pageAyahs = try await api.quranPage(safePage)
            guard !pageAyahs.isEmpty else {
                message = "هذه الصفحة غير متاحة حالياً."
                return
            }
            pageNumber = safePage
            ayahs = pageAyahs
        } catch {
            message = error.localizedDescription
        }
    }

    func nextPage() async {
        guard pageNumber < 604 else { return }
        await go(to: pageNumber + 1)
    }

    func previousPage() async {
        guard pageNumber > 1 else { return }
        await go(to: pageNumber - 1)
    }

    func saveCurrentPage() async {
        guard let lastAyah = ayahs.last, !saving else { return }
        saving = true
        message = ""
        defer { saving = false }
        do {
            progress = try await api.saveQuranReadingProgress(ayah: lastAyah)
            message = "حُفظت الصفحة \(pageNumber) كآخر موضع قراءة."
        } catch {
            message = error.localizedDescription
        }
    }

    func surahName(_ number: Int) -> String {
        surahs[number]?.nameAr ?? "سورة \(number)"
    }

    func hasBismillah(_ number: Int) -> Bool {
        surahs[number]?.hasBismillah ?? (number != 9)
    }
}
