import XCTest
@testable import AlSaad

final class CommunityModelsTests: XCTestCase {
    func testNotificationCenterDecodesBackendContract() throws {
        let json = #"""
        {
          "data": [{
            "id": "2d7cb6ae-96fc-45f2-a641-a72a24d33744",
            "publicId": "ntf_1234567890",
            "type": "SYSTEM",
            "priority": "NORMAL",
            "title": "تنبيه السعد",
            "body": "لديك دعوة جديدة.",
            "icon": null,
            "imageUrl": null,
            "actionUrl": null,
            "isRead": false,
            "readAt": null,
            "isArchived": false,
            "expiresAt": null,
            "createdAt": "2026-08-07T10:00:00.000Z",
            "updatedAt": "2026-08-07T10:00:00.000Z"
          }]
        }
        """#

        let values = try JSONDecoder().decode(
            APIEnvelope<[SaadNotification]>.self,
            from: Data(json.utf8)
        ).data

        XCTAssertEqual(values.first?.title, "تنبيه السعد")
        XCTAssertFalse(values.first?.isRead ?? true)
    }

    func testGroupAndInvitationContractsDecode() throws {
        let groupJSON = #"""
        {
          "data": {
            "publicId": "grp_123456789",
            "name": "صحبة الخير",
            "description": "مجموعة خاصة",
            "status": "ACTIVE",
            "myRole": "OWNER",
            "joinedAt": "2026-08-07T09:00:00.000Z",
            "createdAt": "2026-08-07T09:00:00.000Z",
            "members": [{
              "publicId": "usr_owner",
              "displayName": "أبو سعد",
              "avatarUrl": null,
              "role": "OWNER",
              "joinedAt": "2026-08-07T09:00:00.000Z"
            }]
          }
        }
        """#

        let invitationJSON = #"""
        {
          "data": [{
            "publicId": "inv_123456789",
            "status": "PENDING",
            "message": "أهلاً بك",
            "expiresAt": "2026-08-14T09:00:00.000Z",
            "createdAt": "2026-08-07T09:00:00.000Z",
            "group": {
              "publicId": "grp_123456789",
              "name": "صحبة الخير",
              "description": "مجموعة خاصة",
              "memberCount": 4
            },
            "inviter": {
              "publicId": "usr_owner",
              "displayName": "أبو سعد",
              "avatarUrl": null
            }
          }]
        }
        """#

        let group = try JSONDecoder().decode(
            APIEnvelope<MemberGroupDetail>.self,
            from: Data(groupJSON.utf8)
        ).data
        let invitation = try JSONDecoder().decode(
            APIEnvelope<[GroupInvitation]>.self,
            from: Data(invitationJSON.utf8)
        ).data.first

        XCTAssertEqual(group.myRole, "OWNER")
        XCTAssertEqual(group.members.first?.displayName, "أبو سعد")
        XCTAssertEqual(invitation?.group.memberCount, 4)
        XCTAssertEqual(invitation?.inviter.publicId, "usr_owner")
    }

    func testAbuseReportContractDecodesDuplicateFlag() throws {
        let json = #"""
        {
          "data": {
            "publicId": "rpt_123456789",
            "targetType": "DIRECT_MESSAGE",
            "reason": "HARASSMENT",
            "status": "OPEN",
            "priority": "NORMAL",
            "duplicate": true,
            "createdAt": "2026-08-07T11:00:00.000Z"
          }
        }
        """#

        let report = try JSONDecoder().decode(
            APIEnvelope<AbuseReportResult>.self,
            from: Data(json.utf8)
        ).data

        XCTAssertEqual(report.targetType, "DIRECT_MESSAGE")
        XCTAssertEqual(report.reason, "HARASSMENT")
        XCTAssertTrue(report.duplicate)
    }
}
