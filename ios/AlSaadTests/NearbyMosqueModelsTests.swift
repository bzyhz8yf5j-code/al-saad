import XCTest
@testable import AlSaad

final class NearbyMosqueModelsTests: XCTestCase {
    func testRecentMosqueContractDecodesWithoutDistance() throws {
        let json = #"""
        {
          "data": [{
            "publicId": "msq_1234567890abcdef",
            "name": "جامع السعد",
            "address": "قرب السوق",
            "city": "بغداد",
            "countryCode": "IQ",
            "latitude": 33.31524,
            "longitude": 44.36607,
            "notes": null,
            "ownedByViewer": false,
            "confirmedByViewer": false,
            "confirmationCount": 2,
            "communityVerified": false,
            "createdAt": "2026-09-01T00:00:00.000Z",
            "updatedAt": "2026-09-01T00:00:00.000Z"
          }]
        }
        """#

        let mosque = try JSONDecoder().decode(
            APIEnvelope<[NearbyMosque]>.self,
            from: Data(json.utf8)
        ).data.first

        XCTAssertEqual(mosque?.publicId, "msq_1234567890abcdef")
        XCTAssertEqual(mosque?.locationLabel, "بغداد • قرب السوق")
        XCTAssertNil(mosque?.distanceKm)
        XCTAssertEqual(mosque?.confirmationCount, 2)
    }

    func testNearbyMosqueContractDecodesDistanceAndVerification() throws {
        let json = #"""
        {
          "data": [{
            "publicId": "msq_fedcba0987654321",
            "name": "مسجد قريب",
            "address": null,
            "city": "الرمادي",
            "countryCode": "IQ",
            "latitude": 33.43,
            "longitude": 43.30,
            "notes": "موقع مؤكد",
            "ownedByViewer": false,
            "confirmedByViewer": true,
            "confirmationCount": 3,
            "communityVerified": true,
            "createdAt": "2026-09-01T00:00:00.000Z",
            "updatedAt": "2026-09-01T00:00:00.000Z",
            "distanceKm": 1.24
          }]
        }
        """#

        let mosque = try XCTUnwrap(
            JSONDecoder().decode(
                APIEnvelope<[NearbyMosque]>.self,
                from: Data(json.utf8)
            ).data.first
        )
        let distance = try XCTUnwrap(mosque.distanceKm)

        XCTAssertTrue(mosque.communityVerified)
        XCTAssertTrue(mosque.confirmedByViewer)
        XCTAssertEqual(distance, 1.24, accuracy: 0.001)
        XCTAssertEqual(mosque.coordinate, NearbyCoordinate(latitude: 33.43, longitude: 43.30))
    }

    func testDraftNormalizesArabicDecimalInputAndOptionalFields() throws {
        var draft = NearbyMosqueDraft()
        draft.name = "  جامع   النور  "
        draft.city = " بغداد "
        draft.countryCode = "iq"
        draft.latitude = "33٫31524"
        draft.longitude = "44,36607"
        draft.notes = "  موقع معروف  "

        let request = try draft.validatedRequest()

        XCTAssertEqual(request.name, "جامع النور")
        XCTAssertEqual(request.city, "بغداد")
        XCTAssertEqual(request.countryCode, "IQ")
        XCTAssertEqual(request.latitude, 33.31524, accuracy: 0.000001)
        XCTAssertEqual(request.longitude, 44.36607, accuracy: 0.000001)
        XCTAssertNil(request.address)
        XCTAssertEqual(request.notes, "موقع معروف")
    }

    func testDraftRejectsOutOfRangeCoordinate() {
        var draft = NearbyMosqueDraft()
        draft.name = "جامع الاختبار"
        draft.latitude = "91"
        draft.longitude = "44"

        XCTAssertThrowsError(try draft.validatedRequest()) { error in
            XCTAssertEqual(error as? NearbyMosqueValidationError, .invalidLatitude)
        }
    }

    func testMosquePublicIdentifierStaysInsideOnePathComponent() {
        XCTAssertTrue(APIClient.isValidMosquePublicId("msq_1234567890abcdef"))
        XCTAssertFalse(APIClient.isValidMosquePublicId("msq_1234567890abcdef/confirm"))
        XCTAssertFalse(APIClient.isValidMosquePublicId("../msq_1234567890abcdef"))
    }

    func testConfirmationUpdatesOnlyConfirmationState() {
        let mosque = NearbyMosque(
            publicId: "msq_1234567890abcdef",
            name: "جامع السعد",
            address: nil,
            city: "بغداد",
            countryCode: "IQ",
            latitude: 33.3,
            longitude: 44.3,
            notes: nil,
            ownedByViewer: false,
            confirmedByViewer: false,
            confirmationCount: 2,
            communityVerified: false,
            createdAt: "2026-09-01T00:00:00.000Z",
            updatedAt: "2026-09-01T00:00:00.000Z",
            distanceKm: 2.5
        )
        let result = NearbyMosqueConfirmation(
            confirmed: true,
            duplicate: false,
            confirmationCount: 3,
            communityVerified: true
        )

        let updated = mosque.applying(result)

        XCTAssertEqual(updated.publicId, mosque.publicId)
        XCTAssertEqual(updated.distanceKm, 2.5)
        XCTAssertTrue(updated.confirmedByViewer)
        XCTAssertEqual(updated.confirmationCount, 3)
        XCTAssertTrue(updated.communityVerified)
    }
}
