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

enum AuthenticationOutcome {
    case authenticated
    case twoFactor(challengeToken: String)
}

struct PublicMember: Decodable {
    struct Profile: Decodable {
        let fullName: String?
        let displayName: String?
        let city: String?
        let avatarUrl: String?
    }

    let publicId: String
    let email: String?
    let profile: Profile?
}

enum PrayerName: String, Codable, CaseIterable {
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

struct PrayerMoment: Codable, Hashable {
    let iso: String
    let local: String

    var date: Date? { ISO8601DateFormatter.alSaad.date(from: iso) }
}

struct PrayerDay: Codable, Hashable {
    let date: String
    let timezone: String
    let calculationMethod: String
    let calculationVersion: String
    let times: [PrayerName: PrayerMoment]
}

struct NextPrayer: Codable, Hashable {
    let prayer: PrayerName
    let date: String
    let iso: String
    let local: String

    var moment: Date? { ISO8601DateFormatter.alSaad.date(from: iso) }
}

struct PrayerSchedule: Codable, Hashable {
    let generatedAt: String
    let offlineCacheUntil: String
    let nextPrayer: NextPrayer?
    let days: [PrayerDay]
}

struct PrayerSettings: Codable {
    let locationMode: String
    let city: String?
    let countryCode: String
    let timezone: String
    let alertMode: String
    let minutesBefore: Int
    let soundMode: String
    let fajrEnabled: Bool
    let dhuhrEnabled: Bool
    let asrEnabled: Bool
    let maghribEnabled: Bool
    let ishaEnabled: Bool
    let sunriseEnabled: Bool
    let nightPrayerEnabled: Bool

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

extension ISO8601DateFormatter {
    static let alSaad: ISO8601DateFormatter = {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return formatter
    }()

    static let alSaadFallback: ISO8601DateFormatter = {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime]
        return formatter
    }()

    func alSaadDate(from value: String) -> Date? {
        date(from: value) ?? Self.alSaadFallback.date(from: value)
    }
}
