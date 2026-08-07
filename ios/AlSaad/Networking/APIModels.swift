import Foundation

struct APIEnvelope<Value: Decodable>: Decodable {
    let data: Value
}

struct AuthPayload: Decodable {
    let accessToken: String?
    let refreshToken: String?
    let expiresIn: Int?
    let requiresTwoFactor: Bool?
    let challengeToken: String?
}

enum AuthenticationOutcome: Sendable {
    case authenticated
    case twoFactor(challengeToken: String)
}

struct PublicMember: Decodable, Sendable {
    struct Profile: Decodable, Sendable {
        let fullName: String?
        let displayName: String?
        let city: String?
        let avatarUrl: String?
    }

    let publicId: String
    let email: String?
    let profile: Profile?
}

enum PrayerName: String, Codable, CaseIterable, Hashable, Sendable {
    case fajr = "FAJR"
    case sunrise = "SUNRISE"
    case dhuhr = "DHUHR"
    case asr = "ASR"
    case maghrib = "MAGHRIB"
    case isha = "ISHA"
    case nightPrayer = "NIGHT_PRAYER"

    var arabicName: String {
        switch self {
        case .fajr: "الفجر"
        case .sunrise: "الشروق"
        case .dhuhr: "الظهر"
        case .asr: "العصر"
        case .maghrib: "المغرب"
        case .isha: "العشاء"
        case .nightPrayer: "قيام الليل"
        }
    }
}

struct PrayerMoment: Codable, Sendable {
    let iso: String
    let local: String

    var date: Date? { parseAlSaadISO8601(iso) }
}

struct PrayerDay: Codable, Sendable {
    let date: String
    let timezone: String
    let calculationMethod: String
    let calculationVersion: String
    let times: [PrayerName: PrayerMoment]

    private enum CodingKeys: String, CodingKey {
        case date
        case timezone
        case calculationMethod
        case calculationVersion
        case times
    }

    init(from decoder: Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        date = try container.decode(String.self, forKey: .date)
        timezone = try container.decode(String.self, forKey: .timezone)
        calculationMethod = try container.decode(String.self, forKey: .calculationMethod)
        calculationVersion = try container.decode(String.self, forKey: .calculationVersion)
        let rawTimes = try container.decode([String: PrayerMoment].self, forKey: .times)
        times = Dictionary(uniqueKeysWithValues: rawTimes.compactMap { key, value in
            PrayerName(rawValue: key).map { ($0, value) }
        })
    }

    func encode(to encoder: Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(date, forKey: .date)
        try container.encode(timezone, forKey: .timezone)
        try container.encode(calculationMethod, forKey: .calculationMethod)
        try container.encode(calculationVersion, forKey: .calculationVersion)
        let rawTimes = Dictionary(uniqueKeysWithValues: times.map { ($0.key.rawValue, $0.value) })
        try container.encode(rawTimes, forKey: .times)
    }
}

struct NextPrayer: Codable, Sendable {
    let prayer: PrayerName
    let date: String
    let iso: String
    let local: String

    var moment: Date? { parseAlSaadISO8601(iso) }
}

struct PrayerSchedule: Codable, Sendable {
    let generatedAt: String
    let offlineCacheUntil: String
    let nextPrayer: NextPrayer?
    let days: [PrayerDay]
}

struct PrayerSettings: Codable, Sendable {
    let locationMode: String
    let city: String?
    let countryCode: String
    let latitude: Double?
    let longitude: Double?
    let timezone: String
    let locationConsent: Bool
    let calculationMethod: String
    let madhab: String
    let alertMode: String
    let minutesBefore: Int
    let soundMode: String
    let respectQuietHours: Bool
    let fajrEnabled: Bool
    let dhuhrEnabled: Bool
    let asrEnabled: Bool
    let maghribEnabled: Bool
    let ishaEnabled: Bool
    let sunriseEnabled: Bool
    let nightPrayerEnabled: Bool
    let calculationVersion: String?

    func alertsEnabled(for prayer: PrayerName) -> Bool {
        switch prayer {
        case .fajr: fajrEnabled
        case .sunrise: sunriseEnabled
        case .dhuhr: dhuhrEnabled
        case .asr: asrEnabled
        case .maghrib: maghribEnabled
        case .isha: ishaEnabled
        case .nightPrayer: nightPrayerEnabled
        }
    }
}

struct PrayerSettingsUpdate: Encodable, Sendable {
    let locationMode: String
    let city: String?
    let countryCode: String
    let latitude: Double?
    let longitude: Double?
    let timezone: String
    let locationConsent: Bool
    let calculationMethod: String
    let madhab: String
    let alertMode: String
    let minutesBefore: Int
    let soundMode: String
    let respectQuietHours: Bool
    let fajrEnabled: Bool
    let dhuhrEnabled: Bool
    let asrEnabled: Bool
    let maghribEnabled: Bool
    let ishaEnabled: Bool
    let sunriseEnabled: Bool
    let nightPrayerEnabled: Bool
}

struct SecurityOverview: Decodable, Sendable {
    let emailVerified: Bool
    let phoneVerified: Bool
    let twoFactorEnabled: Bool
    let lastLoginAt: String?
    let passwordChangedAt: String?
    let activeSessions: Int
    let activeDevices: Int
    let trustedDevices: Int
}

struct SecuritySession: Decodable, Identifiable, Sendable {
    struct DeviceSummary: Decodable, Sendable {
        let id: String
        let publicId: String
        let platform: String
        let deviceName: String?
        let deviceModel: String?
        let operatingSystem: String?
        let osVersion: String?
        let appVersion: String?
        let isTrusted: Bool
        let isActive: Bool
        let lastSeenAt: String?
    }

    let id: String
    let publicId: String
    let status: String
    let ipAddress: String?
    let userAgent: String?
    let issuedAt: String
    let expiresAt: String
    let refreshExpiresAt: String
    let lastActivityAt: String
    let revokedAt: String?
    let revokeReason: String?
    let device: DeviceSummary?
    let isCurrent: Bool
}

struct SecurityDevice: Decodable, Identifiable, Sendable {
    let id: String
    let publicId: String
    let platform: String
    let deviceName: String?
    let deviceModel: String?
    let operatingSystem: String?
    let osVersion: String?
    let appVersion: String?
    let isTrusted: Bool
    let isActive: Bool
    let lastIpAddress: String?
    let lastSeenAt: String?
    let createdAt: String
    let updatedAt: String
    let revokedAt: String?
    let isCurrent: Bool
}

func parseAlSaadISO8601(_ value: String) -> Date? {
    let fractional = ISO8601DateFormatter()
    fractional.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    if let date = fractional.date(from: value) { return date }

    let standard = ISO8601DateFormatter()
    standard.formatOptions = [.withInternetDateTime]
    return standard.date(from: value)
}
