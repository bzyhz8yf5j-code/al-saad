import Combine
import Foundation

@MainActor
final class MemberDirectoryStore: ObservableObject {
    @Published var query = ""
    @Published private(set) var results: [MemberSearchResult] = []
    @Published private(set) var nextCursor: String?
    @Published private(set) var loading = false
    @Published var message = ""

    private let api: APIClient
    private var lastSearch = ""

    init(api: APIClient = .shared) {
        self.api = api
    }

    func search() async {
        let clean = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard clean.count >= 2 else {
            results = []
            nextCursor = nil
            message = clean.isEmpty ? "" : "اكتب حرفين على الأقل للبحث."
            lastSearch = ""
            return
        }

        loading = true
        message = ""
        defer { loading = false }
        do {
            let page = try await api.searchMembers(query: clean)
            guard query.trimmingCharacters(in: .whitespacesAndNewlines) == clean else { return }
            results = page.results
            nextCursor = page.nextCursor
            lastSearch = clean
            if results.isEmpty {
                message = "لا توجد نتائج مطابقة ضمن الملفات المسموح بعرضها."
            }
        } catch {
            message = error.localizedDescription
        }
    }

    func loadMore() async {
        guard !loading,
              !lastSearch.isEmpty,
              let cursor = nextCursor
        else { return }
        loading = true
        defer { loading = false }
        do {
            let page = try await api.searchMembers(query: lastSearch, cursor: cursor)
            let existing = Set(results.map(\.publicId))
            results.append(contentsOf: page.results.filter { !existing.contains($0.publicId) })
            nextCursor = page.nextCursor
        } catch {
            message = error.localizedDescription
        }
    }
}
