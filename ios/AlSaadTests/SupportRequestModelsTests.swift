import XCTest
@testable import AlSaad

final class SupportRequestModelsTests: XCTestCase {
    func testSupportDraftNormalizesAndValidates() throws {
        var draft = SupportRequestDraft()
        draft.topic = .messaging
        draft.subject = "  الرسائل   لا تصل  "
        draft.details = "  تظهر المشكلة بعد فتح المحادثة ولا تصل الرسالة إلى الطرف الآخر.  "

        let payload = try draft.validatedPayload()

        XCTAssertEqual(payload.topic, .messaging)
        XCTAssertEqual(payload.subject, "الرسائل لا تصل")
        XCTAssertEqual(payload.details, "تظهر المشكلة بعد فتح المحادثة ولا تصل الرسالة إلى الطرف الآخر.")
    }

    func testSupportDraftRejectsShortDetails() {
        var draft = SupportRequestDraft()
        draft.subject = "مشكلة واضحة"
        draft.details = "قصير"

        XCTAssertThrowsError(try draft.validatedPayload()) { error in
            XCTAssertEqual(error as? SupportRequestValidationError, .detailsTooShort)
        }
    }

    func testSupportRecordDecodesPrivateResponseState() throws {
        let json = #"""
        {
          "publicId": "seed_0123456789abcdef",
          "topic": "PRIVACY",
          "subject": "إعداد الخصوصية",
          "details": "أحتاج مساعدة في فهم حالة الاتصال وآخر ظهور.",
          "status": "APPROVED",
          "response": "تمت مراجعة الإعداد ويمكن تغييره من صفحة الخصوصية.",
          "createdAt": "2026-09-03T10:00:00.000Z",
          "updatedAt": "2026-09-03T11:00:00.000Z"
        }
        """#.data(using: .utf8)!

        let record = try JSONDecoder().decode(SupportRequestRecord.self, from: json)

        XCTAssertEqual(record.topic, .privacy)
        XCTAssertEqual(record.status, .resolved)
        XCTAssertEqual(record.status.title, "تمت المعالجة")
        XCTAssertNotNil(record.response)
    }
}
