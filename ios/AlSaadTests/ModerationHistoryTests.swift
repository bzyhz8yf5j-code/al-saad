import XCTest
@testable import AlSaad

final class ModerationHistoryTests: XCTestCase {
    func testMemberDecisionDecodesAppealEligibilityWithoutReviewerInternals() throws {
        let json = #"""
        {
          "data": [{
            "publicId": "rpt_decision_1",
            "targetType": "DIRECT_MESSAGE",
            "target": {"publicId": "msg_1", "name": null},
            "reason": "INAPPROPRIATE_CONTENT",
            "status": "RESOLVED",
            "resolutionAction": "CONTENT_REMOVED",
            "resolvedAt": "2026-08-07T10:00:00.000Z",
            "overturnedAt": null,
            "appeal": null,
            "appealDeadline": "2026-08-21T10:00:00.000Z",
            "appealEligible": true
          }]
        }
        """#

        let decisions = try JSONDecoder().decode(
            APIEnvelope<[MemberModerationDecision]>.self,
            from: Data(json.utf8)
        ).data

        XCTAssertEqual(decisions.first?.resolutionAction, "CONTENT_REMOVED")
        XCTAssertTrue(decisions.first?.appealEligible == true)
        XCTAssertNil(decisions.first?.appeal)
    }

    func testMemberAppealDecodesFinalOutcome() throws {
        let json = #"""
        {
          "data": [{
            "publicId": "apl_1",
            "status": "OVERTURNED",
            "reason": "أطلب مراجعة القرار لأن المحتوى أزيل بالخطأ.",
            "submittedAt": "2026-08-07T10:05:00.000Z",
            "reviewStartedAt": "2026-08-07T10:10:00.000Z",
            "resolvedAt": "2026-08-07T10:20:00.000Z",
            "outcomeNote": "قُبل الاعتراض وأعيدت الحالة السابقة.",
            "report": {
              "publicId": "rpt_decision_1",
              "targetType": "DIRECT_MESSAGE",
              "reason": "INAPPROPRIATE_CONTENT",
              "resolutionAction": "CONTENT_REMOVED",
              "resolvedAt": "2026-08-07T10:00:00.000Z",
              "overturnedAt": "2026-08-07T10:20:00.000Z"
            }
          }]
        }
        """#

        let appeals = try JSONDecoder().decode(
            APIEnvelope<[MemberModerationAppeal]>.self,
            from: Data(json.utf8)
        ).data

        XCTAssertEqual(appeals.first?.status, "OVERTURNED")
        XCTAssertEqual(appeals.first?.outcomeNote, "قُبل الاعتراض وأعيدت الحالة السابقة.")
    }

    func testNotificationActionRouterAllowsOnlyKnownInternalRoutes() {
        XCTAssertEqual(NotificationDestination.parse("/members/usr_abcd1234"), .member("usr_abcd1234"))
        XCTAssertEqual(NotificationDestination.parse("/groups/grp_abcd1234?source=notification"), .group("grp_abcd1234"))
        XCTAssertEqual(NotificationDestination.parse("/reports"), .moderation)
        XCTAssertEqual(NotificationDestination.parse("/group-invitations"), .groups)
        XCTAssertEqual(NotificationDestination.parse("/mihrab"), .mihrab)

        XCTAssertNil(NotificationDestination.parse("https://example.com/members/usr_abcd1234"))
        XCTAssertNil(NotificationDestination.parse("//example.com/path"))
        XCTAssertNil(NotificationDestination.parse("/members/../admin"))
        XCTAssertNil(NotificationDestination.parse("/unknown/path"))
    }
}
