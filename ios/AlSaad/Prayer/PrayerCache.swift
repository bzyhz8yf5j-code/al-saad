import Foundation

actor PrayerCache {
    static let shared = PrayerCache()

    private let encoder = JSONEncoder()
    private let decoder = JSONDecoder()

    private var fileURL: URL {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        let directory = base.appendingPathComponent("AlSaad", isDirectory: true)
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        return directory.appendingPathComponent("prayer-schedule-v1.json")
    }

    func save(_ schedule: PrayerSchedule) throws {
        let data = try encoder.encode(schedule)
        try data.write(to: fileURL, options: [.atomic, .completeFileProtectionUnlessOpen])
    }

    func load() -> PrayerSchedule? {
        guard let data = try? Data(contentsOf: fileURL) else { return nil }
        return try? decoder.decode(PrayerSchedule.self, from: data)
    }

    func remove() {
        try? FileManager.default.removeItem(at: fileURL)
    }
}
