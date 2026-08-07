import Combine
import Foundation
import UserNotifications

@MainActor
final class PrayerStore: ObservableObject {
    @Published private(set) var settings: PrayerSettings?
    @Published private(set) var schedule: PrayerSchedule?
    @Published private(set) var notificationStatus: UNAuthorizationStatus = .notDetermined
    @Published var message = ""
    @Published var loading = false

    private let api: APIClient
    private let cache: PrayerCache
    private let notifications: LocalPrayerNotificationScheduler

    init(
        api: APIClient = .shared,
        cache: PrayerCache = .shared,
        notifications: LocalPrayerNotificationScheduler = .shared
    ) {
        self.api = api
        self.cache = cache
        self.notifications = notifications
    }

    func load() async {
        if schedule == nil, let cached = await cache.load() {
            schedule = cached
        }
        await refresh(announce: false)
    }

    func refresh(announce: Bool = true) async {
        guard !loading else { return }
        loading = true
        defer { loading = false }

        do {
            async let fetchedSettings = api.prayerSettings()
            async let fetchedSchedule = api.prayerSchedule(days: 7)
            let (newSettings, newSchedule) = try await (fetchedSettings, fetchedSchedule)
            await apply(settings: newSettings, schedule: newSchedule, announce: announce)
        } catch {
            notificationStatus = await notifications.authorizationStatus()
            if let cached = await cache.load() {
                schedule = cached
                if announce { message = "تعذر الاتصال؛ يتم عرض آخر جدول محفوظ على الجهاز." }
            } else if announce {
                message = error.localizedDescription
            }
        }
    }

    func save(_ update: PrayerSettingsUpdate) async -> Bool {
        guard !loading else { return false }
        loading = true
        message = ""
        defer { loading = false }

        do {
            let saved = try await api.updatePrayerSettings(update)
            let newSchedule = try await api.prayerSchedule(days: 7)
            await apply(settings: saved, schedule: newSchedule, announce: false)
            message = "تم حفظ إعدادات محراب السعد وتحديث التنبيهات المحلية على هذا iPhone."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    func enableLocalNotifications() async {
        let granted = await notifications.requestAuthorization()
        notificationStatus = await notifications.authorizationStatus()
        guard granted, let schedule, let settings else {
            message = granted
                ? "احفظ مواقيت الصلاة أولاً ثم أعد المحاولة."
                : "لم يتم السماح بالإشعارات. يمكنك تغيير الإذن من إعدادات iPhone."
            return
        }

        let result = await notifications.reschedule(schedule: schedule, settings: settings)
        message = "تم تفعيل منبّه الصلاة وجدولة \(result.scheduledCount) تنبيهاً على هذا iPhone."
    }

    func clearLocalNotifications() async {
        await notifications.clearPrayerNotifications()
        message = "تم حذف تنبيهات الصلاة المحلية المعلقة من هذا iPhone."
    }

    var notificationStatusText: String {
        switch notificationStatus {
        case .authorized, .provisional: "مفعّل"
        case .denied: "مرفوض من إعدادات الجهاز"
        case .notDetermined: "لم يُطلب بعد"
        case .ephemeral: "مؤقت"
        @unknown default: "غير معروف"
        }
    }

    private func apply(
        settings newSettings: PrayerSettings,
        schedule newSchedule: PrayerSchedule,
        announce: Bool
    ) async {
        settings = newSettings
        schedule = newSchedule
        try? await cache.save(newSchedule)
        notificationStatus = await notifications.authorizationStatus()

        if notificationStatus == .authorized || notificationStatus == .provisional {
            let result = await notifications.reschedule(schedule: newSchedule, settings: newSettings)
            if announce {
                message = "تم تحديث المواقيت وجدولة \(result.scheduledCount) تنبيهاً محلياً."
            }
        } else if announce {
            message = "تم تحديث المواقيت. فعّل إذن الإشعارات لجدولة التنبيهات المحلية."
        }
    }
}
