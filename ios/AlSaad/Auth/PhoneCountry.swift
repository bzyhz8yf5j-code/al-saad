import Foundation

struct PhoneCountry: Identifiable, Hashable {
    let iso2: String
    let nameAr: String
    let dialCode: String
    let flag: String

    var id: String { iso2 }

    static let iraq = PhoneCountry(iso2: "IQ", nameAr: "العراق", dialCode: "+964", flag: "🇮🇶")

    static let supported: [PhoneCountry] = [
        .iraq,
        .init(iso2: "SA", nameAr: "السعودية", dialCode: "+966", flag: "🇸🇦"),
        .init(iso2: "AE", nameAr: "الإمارات", dialCode: "+971", flag: "🇦🇪"),
        .init(iso2: "KW", nameAr: "الكويت", dialCode: "+965", flag: "🇰🇼"),
        .init(iso2: "QA", nameAr: "قطر", dialCode: "+974", flag: "🇶🇦"),
        .init(iso2: "BH", nameAr: "البحرين", dialCode: "+973", flag: "🇧🇭"),
        .init(iso2: "OM", nameAr: "عُمان", dialCode: "+968", flag: "🇴🇲"),
        .init(iso2: "JO", nameAr: "الأردن", dialCode: "+962", flag: "🇯🇴"),
        .init(iso2: "LB", nameAr: "لبنان", dialCode: "+961", flag: "🇱🇧"),
        .init(iso2: "SY", nameAr: "سوريا", dialCode: "+963", flag: "🇸🇾"),
        .init(iso2: "PS", nameAr: "فلسطين", dialCode: "+970", flag: "🇵🇸"),
        .init(iso2: "YE", nameAr: "اليمن", dialCode: "+967", flag: "🇾🇪"),
        .init(iso2: "EG", nameAr: "مصر", dialCode: "+20", flag: "🇪🇬"),
        .init(iso2: "SD", nameAr: "السودان", dialCode: "+249", flag: "🇸🇩"),
        .init(iso2: "LY", nameAr: "ليبيا", dialCode: "+218", flag: "🇱🇾"),
        .init(iso2: "TN", nameAr: "تونس", dialCode: "+216", flag: "🇹🇳"),
        .init(iso2: "DZ", nameAr: "الجزائر", dialCode: "+213", flag: "🇩🇿"),
        .init(iso2: "MA", nameAr: "المغرب", dialCode: "+212", flag: "🇲🇦"),
        .init(iso2: "IR", nameAr: "إيران", dialCode: "+98", flag: "🇮🇷"),
        .init(iso2: "TR", nameAr: "تركيا", dialCode: "+90", flag: "🇹🇷"),
        .init(iso2: "GB", nameAr: "المملكة المتحدة", dialCode: "+44", flag: "🇬🇧"),
        .init(iso2: "DE", nameAr: "ألمانيا", dialCode: "+49", flag: "🇩🇪"),
        .init(iso2: "FR", nameAr: "فرنسا", dialCode: "+33", flag: "🇫🇷"),
        .init(iso2: "NL", nameAr: "هولندا", dialCode: "+31", flag: "🇳🇱"),
        .init(iso2: "SE", nameAr: "السويد", dialCode: "+46", flag: "🇸🇪"),
        .init(iso2: "US", nameAr: "الولايات المتحدة", dialCode: "+1", flag: "🇺🇸"),
        .init(iso2: "CA", nameAr: "كندا", dialCode: "+1", flag: "🇨🇦"),
        .init(iso2: "AU", nameAr: "أستراليا", dialCode: "+61", flag: "🇦🇺"),
        .init(iso2: "IN", nameAr: "الهند", dialCode: "+91", flag: "🇮🇳"),
        .init(iso2: "PK", nameAr: "باكستان", dialCode: "+92", flag: "🇵🇰")
    ]

    func e164(localNumber: String) -> String {
        let digits = localNumber.filter(\.isNumber).drop(while: { $0 == "0" })
        return dialCode + String(digits)
    }

    static func isValidE164(_ value: String) -> Bool {
        value.range(of: #"^\+[1-9][0-9]{7,14}$"#, options: .regularExpression) != nil
    }
}
