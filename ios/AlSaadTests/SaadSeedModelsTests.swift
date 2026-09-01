import XCTest
@testable import AlSaad

final class SaadSeedModelsTests: XCTestCase {
    func testOwnSeedContractDecodesReviewState() throws {
        let json = #"""
        {
          "data": [{
            "publicId": "seed_1234567890abcdef",
            "title": "فكرة لمجلس جديد",
            "idea": "إضافة مجلس أسبوعي مبسط للعائلات داخل السعد.",
            "category": "COMMUNITY",
            "status": "SUBMITTED",
            "moderatorNote": null,
            "reviewedAt": null,
            "createdAt": "2026-09-01T01:00:00.000Z",
            "updatedAt": "2026-09-01T01:00:00.000Z"
          }]
        }
        """#

        let seed = try XCTUnwrap(
            JSONDecoder().decode(
                APIEnvelope<[SaadSeedRecord]>.self,
                from: Data(json.utf8)
            ).data.first
        )

        XCTAssertEqual(seed.publicId, "seed_1234567890abcdef")
        XCTAssertEqual(seed.category, .community)
        XCTAssertEqual(seed.status, .submitted)
        XCTAssertNil(seed.moderatorNote)
    }

    func testApprovedSeedContractKeepsContributorAnonymous() throws {
        let json = #"""
        {
          "data": [{
            "publicId": "seed_fedcba0987654321",
            "title": "ورد عائلي",
            "idea": "اقتراح ورد أسبوعي مشترك لأفراد الأسرة.",
            "category": "FAMILY",
            "contributorLabel": "فكرة من عضو في السعد",
            "approvedAt": "2026-09-01T02:00:00.000Z"
          }]
        }
        """#

        let seed = try XCTUnwrap(
            JSONDecoder().decode(
                APIEnvelope<[ApprovedSaadSeed]>.self,
                from: Data(json.utf8)
            ).data.first
        )

        XCTAssertEqual(seed.category, .family)
        XCTAssertEqual(seed.contributorLabel, "فكرة من عضو في السعد")
    }

    func testDraftNormalizesWhitespaceAndPreservesCategory() throws {
        var draft = SaadSeedDraft()
        draft.title = "  فكرة   للقرآن  "
        draft.idea = "  إضافة   تذكير أسبوعي   بالورد القرآني للأسرة.  "
        draft.category = .quran

        let request = try draft.validatedRequest()

        XCTAssertEqual(request.title, "فكرة للقرآن")
        XCTAssertEqual(request.idea, "إضافة تذكير أسبوعي بالورد القرآني للأسرة.")
        XCTAssertEqual(request.category, .quran)
    }

    func testDraftRejectsShortIdea() {
        var draft = SaadSeedDraft()
        draft.title = "فكرة جيدة"
        draft.idea = "قصيرة"

        XCTAssertThrowsError(try draft.validatedRequest()) { error in
            XCTAssertEqual(error as? SaadSeedValidationError, .ideaTooShort)
        }
    }

    func testAllBackendCategoriesRemainRepresented() {
        XCTAssertEqual(
            Set(SaadSeedCategory.allCases.map(\.rawValue)),
            Set(["GENERAL", "QURAN", "COMMUNITY", "FAMILY", "OTHER"])
        )
    }
}
