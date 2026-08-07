import XCTest
@testable import AlSaad

final class AccountSocialModelsTests: XCTestCase {
    func testMemberSearchPageDecodesPrivacySafeResults() throws {
        let json = #"""
        {
          "data": {
            "results": [{
              "publicId": "usr_abcd1234",
              "displayName": "أبو سعد",
              "fullName": null,
              "countryCode": "IQ",
              "city": "بغداد",
              "avatarUrl": "/api/v1/members/usr_abcd1234/avatar",
              "joinedAt": "2026-08-01T10:00:00.000Z",
              "canDirectMessage": true,
              "canInviteToGroup": false
            }],
            "nextCursor": null
          }
        }
        """#

        let envelope = try JSONDecoder().decode(
            APIEnvelope<MemberSearchPage>.self,
            from: Data(json.utf8)
        )

        XCTAssertEqual(envelope.data.results.first?.displayName, "أبو سعد")
        XCTAssertNil(envelope.data.results.first?.fullName)
        XCTAssertEqual(envelope.data.results.first?.city, "بغداد")
        XCTAssertTrue(envelope.data.results.first?.canDirectMessage == true)
    }

    func testConversationAndMessagesDecodeBackendContract() throws {
        let conversationJSON = #"""
        {
          "data": {
            "results": [{
              "publicId": "conv_123",
              "status": "ACTIVE",
              "participant": {
                "publicId": "usr_friend",
                "displayName": "صديق السعد",
                "avatarUrl": null
              },
              "canSend": true,
              "relationshipBlocked": false,
              "unreadCount": 2,
              "lastMessage": {
                "publicId": "msg_last",
                "sentByMe": false,
                "body": "السلام عليكم",
                "readAt": null,
                "createdAt": "2026-08-07T07:00:00.000Z"
              },
              "lastMessageAt": "2026-08-07T07:00:00.000Z",
              "createdAt": "2026-08-06T07:00:00.000Z"
            }],
            "nextCursor": null
          }
        }
        """#

        let messagesJSON = #"""
        {
          "data": {
            "conversationPublicId": "conv_123",
            "messages": [{
              "publicId": "msg_1",
              "sentByMe": true,
              "body": "وعليكم السلام",
              "isDeleted": false,
              "readAt": null,
              "editedAt": null,
              "createdAt": "2026-08-07T07:01:00.000Z"
            }],
            "nextCursor": null
          }
        }
        """#

        let conversation = try JSONDecoder().decode(
            APIEnvelope<ConversationPage>.self,
            from: Data(conversationJSON.utf8)
        ).data.results.first
        let messages = try JSONDecoder().decode(
            APIEnvelope<DirectMessagePage>.self,
            from: Data(messagesJSON.utf8)
        ).data

        XCTAssertEqual(conversation?.participant.displayName, "صديق السعد")
        XCTAssertEqual(conversation?.unreadCount, 2)
        XCTAssertFalse(conversation?.relationshipBlocked ?? true)
        XCTAssertEqual(messages.messages.first?.body, "وعليكم السلام")
        XCTAssertTrue(messages.messages.first?.sentByMe == true)
    }

    func testNotificationPreferencesDecodeQuietHours() throws {
        let json = #"""
        {
          "data": {
            "pushEnabled": true,
            "emailEnabled": true,
            "smsEnabled": false,
            "inAppEnabled": true,
            "quranReminders": true,
            "memorizationReminders": true,
            "khatmahReminders": true,
            "securityAlerts": true,
            "announcements": true,
            "marketingMessages": false,
            "quietHoursEnabled": true,
            "quietHoursStart": "1970-01-01T22:00:00.000Z",
            "quietHoursEnd": "1970-01-01T06:00:00.000Z"
          }
        }
        """#

        let preferences = try JSONDecoder().decode(
            APIEnvelope<NotificationPreferences>.self,
            from: Data(json.utf8)
        ).data

        XCTAssertTrue(preferences.quietHoursEnabled)
        XCTAssertTrue(preferences.securityAlerts)
        XCTAssertEqual(preferences.quietHoursStart, "1970-01-01T22:00:00.000Z")
    }
}
