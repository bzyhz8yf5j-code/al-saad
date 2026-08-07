import Foundation
import UserNotifications

@MainActor
final class LocalPrayerNotificationScheduler {
    static let shared = LocalPrayerNotificationScheduler()

    private let center = UNUserNotificationCenter.current()
    private let identifierPrefix = "saad.prayer."
    private let maximumPrayerNotifications = 60

    struct Result {
        let authorized: Bool
        let scheduledCount: Int
    }

    func requestAuthorization() async -> Bool {
        do {
            return try await center.requestAuthorization(options: [.alert, .sound, .badge])
        } catch {
            return false
        }
    }

    func authorizationStatus() async -> UNAuthorizationStatus {
        await center.notificationSettings().authorizationStatus
    }

    func reschedule(schedule: PrayerSchedule, settings: PrayerSettings) async -> Result {
        let status = await authorizationStatus()
        guard status == .authorized || status == .provisional else {
            return Result(authorized: false, scheduledCount: 0)
        }

        let existing = await center.pendingNotificationRequests()
        let prayerIdentifiers = existing
            .map(\.identifier)
            .filter { $0.hasPrefix(identifierPrefix) }
        center.removePendingNotificationRequests(withIdentifiers: prayerIdentifiers)

        let candidates = notificationCandidates(schedule: schedule, settings: settings)
            .sorted { $0.fireDate < $1.fireDate }
            .prefix(maximumPrayerNotifications)

        var scheduled = 0
        for candidate in candidates {
            let interval = candidate.fireDate.timeIntervalSinceNow
            guard interval > 1 else { continue }

            let content = UNMutableNotificationContent()
            content.title = candidate.kind == "before"
                ? "اقتربت صلاة \(candidate.prayer.arabicName)"
                : "حان وقت صلاة \(candidate.prayer.arabicName)"
            content.body = candidate.kind == "before"
                ? "بقي \(settings.minutesBefore) دقائق على الصلاة حسب إعدادات محراب السعد."
                : "موعد الصلاة حسب المواقيت المحفوظة في محراب السعد."
            content.sound = .default
            content.userInfo = [
                "source": "mihrab",
                "prayer": candidate.prayer.rawValue,
                "date": candidate.day
            ]

            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: interval, repeats: false)
            let request = UNNotificationRequest(
                identifier: candidate.identifier,
                content: content,
                trigger: trigger
            )
            do {
                try await center.add(request)
                scheduled += 1
            } catch {
                continue
            }
        }

        return Result(authorized: true, scheduledCount: scheduled)
    }

    func clearPrayerNotifications() async {
        let existing = await center.pendingNotificationRequests()
        let prayerIdentifiers = existing
            .map(\.identifier)
            .filter { $0.hasPrefix(identifierPrefix) }
        center.removePendingNotificationRequests(withIdentifiers: prayerIdentifiers)
    }

    private func notificationCandidates(
        schedule: PrayerSchedule,
        settings: PrayerSettings
    ) -> [Candidate] {
        var result: [Candidate] = []
        let now = Date()

        for day in schedule.days {
            for prayer in PrayerName.allCases where settings.alertsEnabled(for: prayer) {
                guard let moment = day.times[prayer], let prayerDate = moment.date else { continue }

                if settings.alertMode == "AT_TIME" || settings.alertMode == "BOTH" {
                    if prayerDate > now {
                        result.append(
                            Candidate(
                                prayer: prayer,
                                day: day.date,
                                kind: "at",
                                fireDate: prayerDate,
                                identifier: identifier(day: day.date, prayer: prayer, kind: "at")
                            )
                        )
                    }
                }

                if settings.alertMode == "BEFORE" || settings.alertMode == "BOTH" {
                    let before = prayerDate.addingTimeInterval(TimeInterval(-settings.minutesBefore * 60))
                    if before > now {
                        result.append(
                            Candidate(
                                prayer: prayer,
                                day: day.date,
                                kind: "before",
                                fireDate: before,
                                identifier: identifier(day: day.date, prayer: prayer, kind: "before")
                            )
                        )
                    }
                }
            }
        }
        return result
    }

    private func identifier(day: String, prayer: PrayerName, kind: String) -> String {
        "\(identifierPrefix)\(day).\(prayer.rawValue.lowercased()).\(kind)"
    }

    private struct Candidate {
        let prayer: PrayerName
        let day: String
        let kind: String
        let fireDate: Date
        let identifier: String
    }
}
