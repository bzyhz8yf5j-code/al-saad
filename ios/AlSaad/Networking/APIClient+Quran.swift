import Foundation

extension APIClient {
    func quranSurahs() async throws -> [QuranSurahInfo] {
        try await request(path: "quran/surahs", method: "GET", body: nil, authenticated: false)
    }

    func quranPage(_ pageNumber: Int) async throws -> [QuranPageAyah] {
        try await request(path: "quran/pages/\(pageNumber)", method: "GET", body: nil, authenticated: false)
    }

    func quranReadingProgress() async throws -> QuranReadingProgress? {
        do {
            return try await request(path: "quran/me/progress", method: "GET", body: nil, authenticated: true)
        } catch APIClientError.invalidResponse {
            return nil
        }
    }

    func saveQuranReadingProgress(ayah: QuranPageAyah) async throws -> QuranReadingProgress {
        let body = try encoder.encode([
            "surahNumber": ayah.surahNumber,
            "ayahNumber": ayah.ayahNumber,
            "pageNumber": ayah.pageNumber
        ])
        return try await request(
            path: "quran/me/progress",
            method: "PUT",
            body: body,
            authenticated: true
        )
    }
}
