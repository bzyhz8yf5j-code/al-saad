import SwiftUI

@MainActor
struct AccountSettingsView: View {
    @EnvironmentObject private var session: SessionStore
    @StateObject private var store = AccountSettingsStore()
    @AppStorage("alSaadAppearanceMode") private var appearanceModeRaw = AlSaadAppearanceMode.system.rawValue

    private var appearanceSelection: Binding<AlSaadAppearanceMode> {
        Binding(
            get: { AlSaadAppearanceMode(rawValue: appearanceModeRaw) ?? .system },
            set: { appearanceModeRaw = $0.rawValue }
        )
    }

    var body: some View {
        Form {
            if !store.message.isEmpty {
                Section {
                    Text(store.message)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }

            profileSection
            privacySection
            experienceSection
            notificationsSection
        }
        .scrollContentBackground(.hidden)
        .background(AlSaadScreenBackground())
        .navigationTitle("إعدادات الحساب")
        .task { await store.load() }
        .refreshable {
            await session.refreshMember()
        }
    }

    private var profileSection: some View {
        Section("الملف الشخصي") {
            TextField("الاسم الكامل", text: $store.fullName)
            TextField("الاسم الظاهر", text: $store.displayName)

            Picker("الجنس", selection: $store.gender) {
                Text("ذكر").tag("MALE")
                Text("أنثى").tag("FEMALE")
                Text("غير محدد").tag("UNSPECIFIED")
            }

            Toggle("حفظ تاريخ الميلاد", isOn: $store.hasBirthDate)
            if store.hasBirthDate {
                DatePicker(
                    "تاريخ الميلاد",
                    selection: $store.birthDate,
                    in: ...Date(),
                    displayedComponents: .date
                )
            }

            TextField("رمز الدولة مثل IQ", text: $store.countryCode)
                .textInputAutocapitalization(.characters)
                .autocorrectionDisabled()
            TextField("المدينة", text: $store.city)
            TextField("نبذة قصيرة", text: $store.biography, axis: .vertical)
                .lineLimit(3...7)

            Button {
                Task {
                    if await store.saveProfile() {
                        await session.refreshMember()
                    }
                }
            } label: {
                saveLabel("حفظ الملف", section: "profile")
            }
            .disabled(store.savingSection != nil)
        }
    }

    private var privacySection: some View {
        Section("الخصوصية والتواصل") {
            Picker("من يرى ملفك", selection: $store.profileVisibility) {
                Text("الجميع").tag("PUBLIC")
                Text("أعضاء السعد").tag("MEMBERS")
                Text("خاص").tag("PRIVATE")
            }
            Toggle("إظهار الاسم الكامل", isOn: $store.showFullName)
            Toggle("إظهار تاريخ الميلاد", isOn: $store.showBirthDate)
            Toggle("إظهار الجنس", isOn: $store.showGender)
            Toggle("إظهار الدولة", isOn: $store.showCountry)
            Toggle("إظهار المدينة", isOn: $store.showCity)
            Toggle("إظهار النبذة", isOn: $store.showBiography)
            Toggle("السماح بالرسائل الخاصة", isOn: $store.allowDirectMessages)
            Toggle("السماح بدعوات المجموعات", isOn: $store.allowGroupInvites)

            Button {
                Task { await store.savePrivacy() }
            } label: {
                saveLabel("حفظ الخصوصية", section: "privacy")
            }
            .disabled(store.savingSection != nil)
        }
    }

    private var experienceSection: some View {
        Section("تجربة السعد") {
            VStack(alignment: .leading, spacing: 10) {
                Label("مظهر السعد", systemImage: "circle.lefthalf.filled")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(AlSaadBrand.emerald)

                Picker("مظهر السعد", selection: appearanceSelection) {
                    ForEach(AlSaadAppearanceMode.allCases) { mode in
                        Text(mode.title).tag(mode)
                    }
                }
                .pickerStyle(.segmented)

                Text("اختر الفاتح أو الداكن، أو اتركه تلقائياً حسب إعدادات الآيفون.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            .padding(.vertical, 4)

            Picker("اللغة", selection: $store.preferredLanguage) {
                Text("العربية").tag("ar")
                Text("English").tag("en")
            }
            TextField("المنطقة الزمنية", text: $store.timezone)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
            Toggle("التخصيص", isOn: $store.personalizationEnabled)
            Toggle("اقتراح المساجد القريبة", isOn: $store.nearbyMosqueSuggestions)
            Toggle("وضع السعد الخفيف", isOn: $store.lightModeEnabled)
            Toggle("اقتراح المحتوى", isOn: $store.contentSuggestionsEnabled)

            Button {
                Task { await store.saveExperience() }
            } label: {
                saveLabel("حفظ تجربة السعد", section: "experience")
            }
            .disabled(store.savingSection != nil)
        }
    }

    private var notificationsSection: some View {
        Section("الإشعارات") {
            Toggle("داخل التطبيق", isOn: $store.inAppEnabled)
            Toggle("Push", isOn: $store.pushEnabled)
            Toggle("البريد الإلكتروني", isOn: $store.emailEnabled)
            Toggle("SMS", isOn: $store.smsEnabled)
            Toggle("تذكير القرآن", isOn: $store.quranReminders)
            Toggle("تذكير الحفظ", isOn: $store.memorizationReminders)
            Toggle("تذكير الختمة", isOn: $store.khatmahReminders)
            Toggle("تنبيهات الأمان", isOn: $store.securityAlerts)
            Toggle("إعلانات السعد", isOn: $store.announcements)
            Toggle("رسائل تعريفية", isOn: $store.marketingMessages)
            Toggle("ساعات الهدوء", isOn: $store.quietHoursEnabled)

            if store.quietHoursEnabled {
                HStack {
                    Text("من")
                    Spacer()
                    TextField("22:00", text: $store.quietHoursStart)
                        .multilineTextAlignment(.trailing)
                        .keyboardType(.numbersAndPunctuation)
                        .frame(width: 90)
                }
                HStack {
                    Text("إلى")
                    Spacer()
                    TextField("06:00", text: $store.quietHoursEnd)
                        .multilineTextAlignment(.trailing)
                        .keyboardType(.numbersAndPunctuation)
                        .frame(width: 90)
                }
            }

            Button {
                Task { await store.saveNotifications() }
            } label: {
                saveLabel("حفظ الإشعارات", section: "notifications")
            }
            .disabled(store.savingSection != nil)
        }
    }

    @ViewBuilder
    private func saveLabel(_ title: String, section: String) -> some View {
        HStack {
            if store.savingSection == section { ProgressView() }
            Text(title)
                .fontWeight(.semibold)
        }
    }
}
