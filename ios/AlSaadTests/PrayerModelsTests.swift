import XCTest
@testable import AlSaad

final class PrayerModelsTests: XCTestCase {
    func testPrayerScheduleDecodesBackendTimeKeys() throws {
        let json = #"""
        {
          "data": {
            "generatedAt": "2026-08-07T04:00:00.000Z",
            "offlineCacheUntil": "2026-08-14",
            "nextPrayer": {
              "prayer": "DHUHR",
              "date": "2026-08-07",
              "iso": "2026-08-07T09:10:00.000Z",
              "local": "12:10"
            },
            "days": [{
              "date": "2026-08-07",
              "timezone": "Asia/Baghdad",
              "calculationMethod": "IRAQ_DEFAULT",
              "calculationVersion": "adhan-js@4.4.4/iraq-egyptian-v1",
              "times": {
                "FAJR": { "iso": "2026-08-07T01:10:00.000Z", "local": "04:10" },
                "DHUHR": { "iso": "2026-08-07T09:10:00.000Z", "local": "12:10" },
                "ASR": { "iso": "2026-08-07T12:45:00.000Z", "local": "15:45" },
                "MAGHRIB": { "iso": "2026-08-07T16:58:00.000Z", "local": "19:58" },
                "ISHA": { "iso": "2026-08-07T18:20:00.000Z", "local": "21:20" }
              }
            }]
          }
        }
        """#

        let envelope = try JSONDecoder().decode(
            APIEnvelope<PrayerSchedule>.self,
            from: Data(json.utf8)
        )

        XCTAssertEqual(envelope.data.nextPrayer?.prayer, .dhuhr)
        XCTAssertEqual(envelope.data.days.first?.times[.fajr]?.local, "04:10")
        XCTAssertEqual(envelope.data.days.first?.times[.isha]?.local, "21:20")
        XCTAssertNotNil(envelope.data.nextPrayer?.moment)
    }

    func testPrayerSettingsSelectEnabledAlerts() {
        let settings = PrayerSettings(
            locationMode: "CITY",
            city: "بغداد",
            countryCode: "IQ",
            latitude: 33.31524,
            longitude: 44.36607,
            timezone: "Asia/Baghdad",
            locationConsent: false,
            calculationMethod: "IRAQ_DEFAULT",
            madhab: "STANDARD",
            alertMode: "BOTH",
            minutesBefore: 10,
            soundMode: "GENTLE",
            respectQuietHours: false,
            fajrEnabled: true,
            dhuhrEnabled: true,
            asrEnabled: false,
            maghribEnabled: true,
            ishaEnabled: true,
            sunriseEnabled: false,
            nightPrayerEnabled: false,
            calculationVersion: "adhan-js@4.4.4/iraq-egyptian-v1"
        )

        XCTAssertTrue(settings.alertsEnabled(for: .fajr))
        XCTAssertFalse(settings.alertsEnabled(for: .asr))
        XCTAssertFalse(settings.alertsEnabled(for: .sunrise))
    }
}
