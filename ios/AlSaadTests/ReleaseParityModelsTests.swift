import XCTest
@testable import AlSaad

final class ReleaseParityModelsTests: XCTestCase {
    func testFamilyDetailDecodesPrivateMembersAndDailyWird() throws {
        let json = #"""
        {
          "data": {
            "publicId": "fam_0123456789abcdef",
            "name": "أسرة النور",
            "description": "ورد يومي خاص",
            "myRole": "OWNER",
            "memberLimit": 12,
            "reminderEnabled": true,
            "reminderTime": "20:30",
            "members": [
              {
                "publicId": "usr_0123456789abcdef",
                "displayName": "عضو السعد",
                "role": "OWNER",
                "joinedAt": "2026-08-28T10:00:00.000Z",
                "completedToday": true,
                "completedAt": "2026-08-28T18:00:00.000Z"
              }
            ],
            "todayWird": {
              "publicId": "fwd_0123456789abcdef",
              "title": "ورد المساء",
              "body": "سورة الملك",
              "dateKey": "2026-08-28T00:00:00.000Z",
              "completionCount": 1,
              "completedByViewer": true
            }
          }
        }
        """#.data(using: .utf8)!

        let detail = try JSONDecoder().decode(APIEnvelope<FamilyDetail>.self, from: json).data
        XCTAssertEqual(detail.name, "أسرة النور")
        XCTAssertEqual(detail.memberLimit, 12)
        XCTAssertEqual(detail.members.first?.role, "OWNER")
        XCTAssertEqual(detail.todayWird?.title, "ورد المساء")
        XCTAssertTrue(detail.todayWird?.completedByViewer == true)
    }

    func testFamilyInvitationDeclineDecodesWithoutFamilyIdentifier() throws {
        let json = #"{"data":{"accepted":false}}"#.data(using: .utf8)!
        let result = try JSONDecoder().decode(APIEnvelope<FamilyInvitationResponse>.self, from: json).data
        XCTAssertFalse(result.accepted)
        XCTAssertNil(result.familyPublicId)
    }

    func testMemorialProfileDecodesPrivacySafeFeedContract() throws {
        let json = #"""
        {
          "data": {
            "publicId": "mem_0123456789abcdef",
            "ownedByViewer": false,
            "fullName": "عبد الله",
            "deathDate": "2026-08-20T00:00:00.000Z",
            "relationship": null,
            "city": "الرمادي",
            "biography": "رحمه الله رحمة واسعة",
            "photoPublicId": "fil_0123456789abcdef",
            "status": "ACTIVE",
            "fatihaRead": false,
            "fatihaCount": 7,
            "createdAt": "2026-08-28T10:00:00.000Z",
            "updatedAt": "2026-08-28T10:00:00.000Z"
          }
        }
        """#.data(using: .utf8)!

        let memorial = try JSONDecoder().decode(APIEnvelope<MemorialProfile>.self, from: json).data
        XCTAssertEqual(memorial.fullName, "عبد الله")
        XCTAssertEqual(memorial.photoPublicId, "fil_0123456789abcdef")
        XCTAssertEqual(memorial.fatihaCount, 7)
        XCTAssertFalse(memorial.ownedByViewer)
    }

    func testFatihaResponseTracksIdempotency() throws {
        let json = #"{"data":{"read":true,"duplicate":true,"fatihaCount":11}}"#.data(using: .utf8)!
        let result = try JSONDecoder().decode(APIEnvelope<MemorialFatihaResult>.self, from: json).data
        XCTAssertTrue(result.read)
        XCTAssertTrue(result.duplicate)
        XCTAssertEqual(result.fatihaCount, 11)
    }

    func testDuaRequestDecodesUnifiedRahmatContract() throws {
        let json = #"""
        {
          "data": {
            "publicId": "dua_0123456789abcdef",
            "ownedByViewer": false,
            "category": "RELIEF",
            "visibility": "MEMBERS",
            "body": "اللهم يسّر أمري",
            "isAnonymous": true,
            "status": "OPEN",
            "author": {
              "displayName": "فاعل خير",
              "anonymous": true
            },
            "prayed": false,
            "saved": false,
            "prayerCount": 5,
            "answeredAt": null,
            "closedAt": null,
            "createdAt": "2026-09-19T04:00:00.000Z",
            "updatedAt": "2026-09-19T04:00:00.000Z"
          }
        }
        """#.data(using: .utf8)!

        let request = try JSONDecoder().decode(APIEnvelope<DuaRequest>.self, from: json).data
        XCTAssertEqual(request.category, .relief)
        XCTAssertEqual(request.visibility, .members)
        XCTAssertEqual(request.author.displayName, "فاعل خير")
        XCTAssertEqual(request.prayerCount, 5)
        XCTAssertFalse(request.prayed)
    }

    func testMemorialDeleteResultDecodes() throws {
        let json = #"{"data":{"deleted":true}}"#.data(using: .utf8)!
        let result = try JSONDecoder().decode(APIEnvelope<MemorialDeleteResult>.self, from: json).data
        XCTAssertTrue(result.deleted)
    }

}
