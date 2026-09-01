import XCTest
@testable import AlSaad

final class SaadImpactModelsTests: XCTestCase {
    func testSaadImpactPayloadDecodesCardAndAchievements() throws {
        let json = #"""
        {
          "identity": {
            "publicId": "usr_test",
            "fullName": "محمد",
            "displayName": "محمد",
            "biography": null,
            "location": { "countryCode": "IQ", "city": "Baghdad" },
            "memberSince": "2026-08-01T10:00:00.000Z",
            "roles": []
          },
          "card": {
            "level": 4,
            "totalPoints": 810,
            "nextLevelAt": 1000,
            "levelProgress": 24,
            "frame": "SILVER"
          },
          "quran": {
            "bookmarks": 5,
            "completedWirds": 8,
            "completedKhatmahs": 1,
            "completedMemorizationSessions": 3,
            "completedMemorizationPlans": 1,
            "averageMemorizationGrade": 92.5,
            "readingProgress": null
          },
          "achievements": [
            { "code": "FIRST_WIRD", "titleAr": "أول ورد", "unlocked": true, "progress": 1, "target": 1 },
            { "code": "TEN_WIRDS", "titleAr": "عشرة أوراد", "unlocked": false, "progress": 8, "target": 10 }
          ],
          "unlockedAchievements": 1,
          "totalAchievements": 2
        }
        """#.data(using: .utf8)!

        let payload = try JSONDecoder().decode(SaadImpactPayload.self, from: json)

        XCTAssertEqual(payload.card.level, 4)
        XCTAssertEqual(payload.card.totalPoints, 810)
        XCTAssertEqual(payload.quran.completedWirds, 8)
        XCTAssertEqual(payload.quran.averageMemorizationGrade, 92.5)
        XCTAssertEqual(payload.achievements.count, 2)
        XCTAssertEqual(payload.achievements[1].percent, 80)
    }

    func testGrowthStagesRemainStableAcrossReleaseLevels() {
        XCTAssertEqual(SaadGrowthStage.resolve(level: 1), .seed)
        XCTAssertEqual(SaadGrowthStage.resolve(level: 2), .sprout)
        XCTAssertEqual(SaadGrowthStage.resolve(level: 5), .sapling)
        XCTAssertEqual(SaadGrowthStage.resolve(level: 7), .growing)
        XCTAssertEqual(SaadGrowthStage.resolve(level: 9), .shade)
        XCTAssertEqual(SaadGrowthStage.resolve(level: 30), .shade)
    }

    func testGrowthStageProgressUsesCurrentLevelProgress() {
        XCTAssertEqual(SaadGrowthStage.progress(level: 2, levelProgress: 50), 25)
        XCTAssertEqual(SaadGrowthStage.progress(level: 3, levelProgress: 100), 100)
        XCTAssertEqual(SaadGrowthStage.progress(level: 9, levelProgress: 0), 100)
    }
}
