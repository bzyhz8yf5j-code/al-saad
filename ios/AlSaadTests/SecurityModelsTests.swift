import XCTest
@testable import AlSaad

final class SecurityModelsTests: XCTestCase {
    func testSecuritySessionsDecodeCurrentDevice() throws {
        let json = #"""
        {
          "data": [{
            "id": "11111111-1111-4111-8111-111111111111",
            "publicId": "ses_example",
            "status": "ACTIVE",
            "ipAddress": "127.0.0.1",
            "userAgent": "AlSaad/0.2",
            "issuedAt": "2026-08-07T04:00:00.000Z",
            "expiresAt": "2026-08-07T04:15:00.000Z",
            "refreshExpiresAt": "2026-09-06T04:00:00.000Z",
            "lastActivityAt": "2026-08-07T04:10:00.000Z",
            "revokedAt": null,
            "revokeReason": null,
            "device": {
              "id": "22222222-2222-4222-8222-222222222222",
              "publicId": "dev_example",
              "platform": "IOS",
              "deviceName": "تطبيق السعد على iPhone",
              "deviceModel": "iPhone",
              "operatingSystem": "iOS",
              "osVersion": "18.0",
              "appVersion": "0.2.0",
              "isTrusted": true,
              "isActive": true,
              "lastSeenAt": "2026-08-07T04:10:00.000Z"
            },
            "isCurrent": true
          }]
        }
        """#

        let envelope = try JSONDecoder().decode(
            APIEnvelope<[SecuritySession]>.self,
            from: Data(json.utf8)
        )

        XCTAssertEqual(envelope.data.count, 1)
        XCTAssertTrue(envelope.data[0].isCurrent)
        XCTAssertEqual(envelope.data[0].device?.platform, "IOS")
        XCTAssertTrue(envelope.data[0].device?.isTrusted == true)
    }

    func testSecurityDevicesDecodeCurrentFlag() throws {
        let json = #"""
        {
          "data": [{
            "id": "22222222-2222-4222-8222-222222222222",
            "publicId": "dev_example",
            "platform": "IOS",
            "deviceName": "تطبيق السعد على iPhone",
            "deviceModel": "iPhone",
            "operatingSystem": "iOS",
            "osVersion": "18.0",
            "appVersion": "0.2.0",
            "isTrusted": false,
            "isActive": true,
            "lastIpAddress": "127.0.0.1",
            "lastSeenAt": "2026-08-07T04:10:00.000Z",
            "createdAt": "2026-08-07T04:00:00.000Z",
            "updatedAt": "2026-08-07T04:10:00.000Z",
            "revokedAt": null,
            "isCurrent": true
          }]
        }
        """#

        let envelope = try JSONDecoder().decode(
            APIEnvelope<[SecurityDevice]>.self,
            from: Data(json.utf8)
        )

        XCTAssertTrue(envelope.data[0].isCurrent)
        XCTAssertEqual(envelope.data[0].deviceName, "تطبيق السعد على iPhone")
    }
}
