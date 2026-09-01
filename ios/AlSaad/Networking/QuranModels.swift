import Foundation

struct QuranPageAyah: Decodable, Identifiable, Sendable {
    let surahNumber: Int
    let ayahNumber: Int
    let globalNumber: Int
    let uthmaniText: String
    let textHash: String
    let juzNumber: Int
    let hizbNumber: Int
    let pageNumber: Int
    let sajdahType: String?

    var id: Int { globalNumber }
}

struct QuranSurahInfo: Decodable, Identifiable, Sendable {
    let surahNumber: Int
    let nameAr: String
    let nameEn: String?
    let revelationPlace: String
    let versesCount: Int
    let revelationOrder: Int?
    let hasBismillah: Bool

    var id: Int { surahNumber }
}

struct QuranReadingProgress: Decodable, Sendable {
    let surahNumber: Int
    let ayahNumber: Int
    let pageNumber: Int
    let lastReadAt: String
}
