import XCTest
@testable import AlSaad

final class AuthQiblaMushafTests: XCTestCase {
    func testIraqPhoneFormattingUsesVisibleCountryPrefix() {
        XCTAssertEqual(PhoneCountry.iraq.e164(localNumber: "0770 123 4567"), "+9647701234567")
        XCTAssertTrue(PhoneCountry.isValidE164("+9647701234567"))
        XCTAssertFalse(PhoneCountry.isValidE164("07701234567"))
    }

    func testQiblaBearingFromBaghdadPointsSouthSouthWest() {
        let bearing = QiblaDirection.bearing(latitude: 33.3152, longitude: 44.3661)
        XCTAssertEqual(bearing, 199.82, accuracy: 0.5)
    }

    func testQiblaRelativeDirectionUsesShortestGuidance() {
        XCTAssertEqual(QiblaDirection.relativeDirection(qiblaBearing: 200, deviceHeading: 190), 10, accuracy: 0.001)
        XCTAssertEqual(QiblaDirection.shortestOffset(350), -10, accuracy: 0.001)
        XCTAssertEqual(QiblaDirection.shortestOffset(10), 10, accuracy: 0.001)
    }

    func testQuranPageAyahDecodesBackendContract() throws {
        let json = """
        {
          "surahNumber": 1,
          "ayahNumber": 1,
          "globalNumber": 1,
          "uthmaniText": "بِسْمِ ٱللَّهِ",
          "textHash": "abc",
          "juzNumber": 1,
          "hizbNumber": 1,
          "pageNumber": 1,
          "sajdahType": null
        }
        """.data(using: .utf8)!

        let ayah = try JSONDecoder().decode(QuranPageAyah.self, from: json)
        XCTAssertEqual(ayah.pageNumber, 1)
        XCTAssertEqual(ayah.surahNumber, 1)
        XCTAssertEqual(ayah.ayahNumber, 1)
        XCTAssertEqual(ayah.uthmaniText, "بِسْمِ ٱللَّهِ")
    }
}
