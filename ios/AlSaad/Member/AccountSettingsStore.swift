import Combine
import Foundation

@MainActor
final class AccountSettingsStore: ObservableObject {
    @Published var fullName = ""
    @Published var displayName = ""
    @Published var gender = "MALE"
    @Published var birthDate = Date(timeIntervalSince1970: 0)
    @Published var hasBirthDate = false
    @Published var countryCode = "IQ"
    @Published var city = ""
    @Published var biography = ""

    @Published var profileVisibility = "MEMBERS"
    @Published var showFullName = true
    @Published var showBirthDate = false
    @Published var showGender = true
    @Published var showCountry = true
    @Published var showCity = true
    @Published var showBiography = true
    @Published var showOnlineStatus = true
    @Published var allowDirectMessages = true
    @Published var allowGroupInvites = true

    @Published var preferredLanguage = "ar"
    @Published var timezone = "Asia/Baghdad"
    @Published var personalizationEnabled = true
    @Published var nearbyMosqueSuggestions = true
    @Published var lightModeEnabled = false
    @Published var contentSuggestionsEnabled = true

    @Published var pushEnabled = true
    @Published var emailEnabled = true
    @Published var smsEnabled = false
    @Published var inAppEnabled = true
    @Published var quranReminders = true
    @Published var memorizationReminders = true
    @Published var khatmahReminders = true
    @Published var securityAlerts = true
    @Published var announcements = true
    @Published var marketingMessages = false
    @Published var quietHoursEnabled = false
    @Published var quietHoursStart = "22:00"
    @Published var quietHoursEnd = "06:00"

    @Published private(set) var loaded = false
    @Published private(set) var savingSection: String?
    @Published var message = ""

    private let api: APIClient

    init(api: APIClient = .shared) {
        self.api = api
    }

    func load() async {
        guard !loaded else { return }
        message = ""
        do {
            async let account = api.accountSnapshot()
            async let privacy = api.privacySettings()
            async let preferences = api.accountPreferences()
            async let notifications = api.notificationPreferences()
            let (accountValue, privacyValue, preferenceValue, notificationValue) = try await (
                account,
                privacy,
                preferences,
                notifications
            )
            apply(account: accountValue)
            apply(privacy: privacyValue)
            apply(preferences: preferenceValue)
            apply(notifications: notificationValue)
            loaded = true
        } catch {
            message = error.localizedDescription
        }
    }

    func saveProfile() async -> Bool {
        let cleanFullName = fullName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard cleanFullName.count >= 2 else {
            message = "الاسم الكامل يجب أن يحتوي على حرفين على الأقل."
            return false
        }
        savingSection = "profile"
        message = ""
        defer { savingSection = nil }
        do {
            let birth = hasBirthDate ? Self.isoDay(birthDate) : nil
            let account = try await api.updateProfile(
                fullName: cleanFullName,
                displayName: displayName,
                gender: gender,
                birthDate: birth,
                countryCode: countryCode,
                city: city,
                biography: biography
            )
            apply(account: account)
            message = "تم حفظ الملف الشخصي."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    func savePrivacy() async {
        savingSection = "privacy"
        message = ""
        defer { savingSection = nil }
        do {
            let next = PrivacySettings(
                profileVisibility: profileVisibility,
                showFullName: showFullName,
                showBirthDate: showBirthDate,
                showGender: showGender,
                showCountry: showCountry,
                showCity: showCity,
                showBiography: showBiography,
                showOnlineStatus: showOnlineStatus,
                allowDirectMessages: allowDirectMessages,
                allowGroupInvites: allowGroupInvites
            )
            apply(privacy: try await api.updatePrivacy(next))
            message = "تم حفظ إعدادات الخصوصية."
        } catch {
            message = error.localizedDescription
        }
    }

    func saveExperience() async {
        savingSection = "experience"
        message = ""
        defer { savingSection = nil }
        do {
            let next = AccountPreferences(
                preferredLanguage: preferredLanguage,
                timezone: timezone,
                personalizationEnabled: personalizationEnabled,
                nearbyMosqueSuggestions: nearbyMosqueSuggestions,
                lightModeEnabled: lightModeEnabled,
                contentSuggestionsEnabled: contentSuggestionsEnabled
            )
            apply(preferences: try await api.updateAccountPreferences(next))
            message = "تم حفظ تفضيلات تجربة السعد."
        } catch {
            message = error.localizedDescription
        }
    }

    func saveNotifications() async {
        guard !quietHoursEnabled || (Self.isHHmm(quietHoursStart) && Self.isHHmm(quietHoursEnd)) else {
            message = "ساعات الهدوء يجب أن تكون بصيغة HH:mm."
            return
        }
        savingSection = "notifications"
        message = ""
        defer { savingSection = nil }
        do {
            let next = try await api.updateNotificationPreferences(
                pushEnabled: pushEnabled,
                emailEnabled: emailEnabled,
                smsEnabled: smsEnabled,
                inAppEnabled: inAppEnabled,
                quranReminders: quranReminders,
                memorizationReminders: memorizationReminders,
                khatmahReminders: khatmahReminders,
                securityAlerts: securityAlerts,
                announcements: announcements,
                marketingMessages: marketingMessages,
                quietHoursEnabled: quietHoursEnabled,
                quietHoursStart: quietHoursStart,
                quietHoursEnd: quietHoursEnd
            )
            apply(notifications: next)
            message = "تم حفظ تفضيلات الإشعارات."
        } catch {
            message = error.localizedDescription
        }
    }

    private func apply(account: AccountSnapshot) {
        fullName = account.profile?.fullName ?? ""
        displayName = account.profile?.displayName ?? ""
        gender = account.profile?.gender ?? "MALE"
        countryCode = account.profile?.countryCode ?? "IQ"
        city = account.profile?.city ?? ""
        biography = account.profile?.biography ?? ""
        if let value = account.profile?.birthDate, let date = Self.parseDate(value) {
            birthDate = date
            hasBirthDate = true
        } else {
            hasBirthDate = false
        }
    }

    private func apply(privacy: PrivacySettings) {
        profileVisibility = privacy.profileVisibility
        showFullName = privacy.showFullName
        showBirthDate = privacy.showBirthDate
        showGender = privacy.showGender
        showCountry = privacy.showCountry
        showCity = privacy.showCity
        showBiography = privacy.showBiography
        showOnlineStatus = privacy.showOnlineStatus
        allowDirectMessages = privacy.allowDirectMessages
        allowGroupInvites = privacy.allowGroupInvites
    }

    private func apply(preferences: AccountPreferences) {
        preferredLanguage = preferences.preferredLanguage
        timezone = preferences.timezone
        personalizationEnabled = preferences.personalizationEnabled
        nearbyMosqueSuggestions = preferences.nearbyMosqueSuggestions
        lightModeEnabled = preferences.lightModeEnabled
        contentSuggestionsEnabled = preferences.contentSuggestionsEnabled
    }

    private func apply(notifications: NotificationPreferences) {
        pushEnabled = notifications.pushEnabled
        emailEnabled = notifications.emailEnabled
        smsEnabled = notifications.smsEnabled
        inAppEnabled = notifications.inAppEnabled
        quranReminders = notifications.quranReminders
        memorizationReminders = notifications.memorizationReminders
        khatmahReminders = notifications.khatmahReminders
        securityAlerts = notifications.securityAlerts
        announcements = notifications.announcements
        marketingMessages = notifications.marketingMessages
        quietHoursEnabled = notifications.quietHoursEnabled
        quietHoursStart = Self.hhmm(notifications.quietHoursStart) ?? quietHoursStart
        quietHoursEnd = Self.hhmm(notifications.quietHoursEnd) ?? quietHoursEnd
    }

    private static func isoDay(_ date: Date) -> String {
        let formatter = DateFormatter()
        formatter.calendar = Calendar(identifier: .gregorian)
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = TimeZone(secondsFromGMT: 0)
        formatter.dateFormat = "yyyy-MM-dd'T'00:00:00.000'Z'"
        return formatter.string(from: date)
    }

    private static func parseDate(_ value: String) -> Date? {
        if let date = parseAlSaadISO8601(value) { return date }
        let formatter = DateFormatter()
        formatter.calendar = Calendar(identifier: .gregorian)
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = TimeZone(secondsFromGMT: 0)
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter.date(from: String(value.prefix(10)))
    }

    private static func hhmm(_ value: String?) -> String? {
        guard let value else { return nil }
        if value.count >= 5, value.first?.isNumber == true, value.dropFirst(2).first == ":" {
            return String(value.prefix(5))
        }
        guard let t = value.firstIndex(of: "T") else { return nil }
        let start = value.index(after: t)
        let tail = value[start...]
        guard tail.count >= 5 else { return nil }
        return String(tail.prefix(5))
    }

    private static func isHHmm(_ value: String) -> Bool {
        let parts = value.split(separator: ":")
        guard parts.count == 2,
              let hour = Int(parts[0]),
              let minute = Int(parts[1])
        else { return false }
        return (0...23).contains(hour) && (0...59).contains(minute) && value.count == 5
    }
}
