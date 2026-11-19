import SwiftUI

@MainActor
struct AccountSettingsView: View {
    @EnvironmentObject private var session: SessionStore
    @Environment(\.colorScheme) private var colorScheme
    @StateObject private var store = AccountSettingsStore()
    @AppStorage("alSaadAppearanceMode") private var appearanceModeRaw = AlSaadAppearanceMode.system.rawValue
    @AppStorage("alSaadFontSize") private var fontSizeRaw = AlSaadFontSize.standard.rawValue
    @AppStorage("alSaadReduceMotion") private var reduceMotion = false

    private var appearanceSelection: Binding<AlSaadAppearanceMode> {
        Binding(
            get: { AlSaadAppearanceMode(rawValue: appearanceModeRaw) ?? .system },
            set: { appearanceModeRaw = $0.rawValue }
        )
    }

    private var fontSizeSelection: Binding<AlSaadFontSize> {
        Binding(
            get: { AlSaadFontSize(rawValue: fontSizeRaw) ?? .standard },
            set: { fontSizeRaw = $0.rawValue }
        )
    }

    var body: some View {
        Form {
            Section {
                settingsHero
                    .listRowInsets(EdgeInsets())
                    .listRowBackground(Color.clear)
            }

            if !store.message.isEmpty {
                Section {
                    HStack(spacing: 10) {
                        Image(systemName: "checkmark.circle.fill")
                            .foregroundStyle(colorScheme == .dark ? AlSaadBrand.goldLight : AlSaadBrand.navy)
                        Text(store.message)
                            .font(.footnote.weight(.semibold))
                            .foregroundStyle(.secondary)
                    }
                    .padding(13)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 15, style: .continuous))
                }
                .listRowBackground(Color.clear)
            }

            profileSection
            privacySection
            experienceSection
            notificationsSection
        }
        .scrollContentBackground(.hidden)
        .background(AlSaadScreenBackground())
        .tint(AlSaadBrand.emerald)
        .navigationTitle("إعدادات الحساب")
        .navigationBarTitleDisplayMode(.inline)
        .task { await store.load() }
        .refreshable { await session.refreshMember() }
    }

    private var settingsHero: some View {
        HStack(alignment: .center, spacing: 15) {
            VStack(alignment: .leading, spacing: 5) {
                Text("أمانة السعد")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                Text("حساب بسيط وواضح")
                    .font(.title2.bold())
                    .foregroundStyle(.white)
                Text("عدّل الأساسيات أولاً وافتح التفاصيل فقط عند الحاجة.")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.73))
                    .lineSpacing(3)
            }
            Spacer(minLength: 8)
            Image(systemName: "slider.horizontal.3")
                .font(.title2.weight(.semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 54, height: 54)
                .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                .overlay {
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .stroke(AlSaadBrand.gold.opacity(0.22), lineWidth: 1)
                }
        }
        .alSaadHero()
        .padding(.vertical, 3)
    }

    private var profileSection: some View {
        Section {
            SettingsCard {
                SettingsSectionTitle(icon: "person.crop.circle.fill", title: "الملف الشخصي", subtitle: "المعلومات التي تحتاجها داخل السعد")

                SettingsFieldLabel("الاسم الكامل")
                TextField("الاسم الكامل", text: $store.fullName)
                    .textFieldStyle(.roundedBorder)

                SettingsFieldLabel("الاسم الظاهر")
                TextField("الاسم الذي يراه الأعضاء", text: $store.displayName)
                    .textFieldStyle(.roundedBorder)

                SettingsFieldLabel("المدينة")
                TextField("المدينة", text: $store.city)
                    .textFieldStyle(.roundedBorder)

                DisclosureGroup("معلومات إضافية اختيارية") {
                    VStack(alignment: .leading, spacing: 13) {
                        SettingsFieldLabel("الجنس")
                        Picker("الجنس", selection: $store.gender) {
                            Text("ذكر").tag("MALE")
                            Text("أنثى").tag("FEMALE")
                            Text("غير محدد").tag("UNSPECIFIED")
                        }
                        .pickerStyle(.segmented)

                        Toggle("حفظ تاريخ الميلاد", isOn: $store.hasBirthDate)
                        if store.hasBirthDate {
                            DatePicker(
                                "تاريخ الميلاد",
                                selection: $store.birthDate,
                                in: ...Date(),
                                displayedComponents: .date
                            )
                        }

                        SettingsFieldLabel("رمز الدولة")
                        TextField("IQ", text: $store.countryCode)
                            .textInputAutocapitalization(.characters)
                            .autocorrectionDisabled()
                            .textFieldStyle(.roundedBorder)

                        SettingsFieldLabel("نبذة قصيرة")
                        TextField("نبذة قصيرة", text: $store.biography, axis: .vertical)
                            .lineLimit(3...7)
                            .textFieldStyle(.roundedBorder)
                    }
                    .padding(.top, 10)
                }
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(colorScheme == .dark ? AlSaadBrand.goldLight : AlSaadBrand.navyDeep)

                Button {
                    Task {
                        if await store.saveProfile() {
                            await session.refreshMember()
                        }
                    }
                } label: {
                    saveLabel("حفظ الملف", section: "profile")
                }
                .buttonStyle(AlSaadPrimaryButtonStyle())
                .disabled(store.savingSection != nil)
            }
        }
        .listRowInsets(EdgeInsets())
        .listRowBackground(Color.clear)
    }

    private var privacySection: some View {
        Section {
            SettingsCard {
                SettingsSectionTitle(
                    icon: "hand.raised.fill",
                    title: "الخصوصية والتواصل",
                    subtitle: "من يشوفك، شنو يظهر، ومن يقدر يتواصل وياك"
                )

                PrivacySettingsGroup(
                    index: "01",
                    title: "من يشوف ملفك؟",
                    subtitle: "هذا هو المفتاح الرئيسي لظهور حسابك داخل السعد"
                ) {
                    Picker("من يرى ملفك", selection: $store.profileVisibility) {
                        Text("الجميع").tag("PUBLIC")
                        Text("أعضاء السعد").tag("MEMBERS")
                        Text("خاص").tag("PRIVATE")
                    }
                    .pickerStyle(.segmented)

                    Text("حتى إذا كان الملف ظاهراً، التفاصيل التالية تبقى تحت سيطرتك بشكل مستقل.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .lineSpacing(3)
                }

                PrivacySettingsGroup(
                    index: "02",
                    title: "شنو يظهر عنك؟",
                    subtitle: "فعّل فقط المعلومات اللي مرتاح تشاركها"
                ) {
                    privacyToggle(
                        "الاسم الكامل",
                        subtitle: "الاسم الظاهر يبقى هو الخيار الأخف للمجتمع.",
                        isOn: $store.showFullName
                    )
                    privacyToggle("تاريخ الميلاد", isOn: $store.showBirthDate)
                    privacyToggle("الجنس", isOn: $store.showGender)
                    privacyToggle("الدولة", isOn: $store.showCountry)
                    privacyToggle("المدينة", isOn: $store.showCity)
                    privacyToggle("النبذة", isOn: $store.showBiography)
                }

                PrivacySettingsGroup(
                    index: "03",
                    title: "الحضور والتواصل",
                    subtitle: "غيّر التواصل بدون ما تغيّر بقية ملفك"
                ) {
                    privacyToggle(
                        "حالة الاتصال وآخر ظهور",
                        subtitle: "عند إيقافها ما تظهر حالة اتصالك للآخرين.",
                        isOn: $store.showOnlineStatus
                    )
                    privacyToggle(
                        "الرسائل الخاصة",
                        subtitle: "إيقافها يمنع بدء محادثات خاصة جديدة معك.",
                        isOn: $store.allowDirectMessages
                    )
                    privacyToggle("دعوات المجموعات", isOn: $store.allowGroupInvites)
                }

                HStack(alignment: .top, spacing: 9) {
                    Image(systemName: "lock.shield.fill")
                        .foregroundStyle(AlSaadBrand.gold)
                    VStack(alignment: .leading, spacing: 3) {
                        Text("قاعدة السعد")
                            .font(.caption.weight(.bold))
                            .foregroundStyle(colorScheme == .dark ? AlSaadBrand.goldLight : AlSaadBrand.navyDeep)
                        Text("المعرّفات الداخلية تبقى خلف الواجهة، وهذه الخيارات هي اللي تتحكم بما يراه العضو.")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                            .lineSpacing(3)
                    }
                }
                .padding(12)
                .background(
                    AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.07 : 0.08),
                    in: RoundedRectangle(cornerRadius: 14, style: .continuous)
                )

                Button {
                    Task { await store.savePrivacy() }
                } label: {
                    saveLabel("حفظ الخصوصية", section: "privacy")
                }
                .buttonStyle(AlSaadPrimaryButtonStyle())
                .disabled(store.savingSection != nil)
            }
        }
        .listRowInsets(EdgeInsets())
        .listRowBackground(Color.clear)
    }

    private var experienceSection: some View {
        Section {
            SettingsCard {
                SettingsSectionTitle(icon: "sparkles", title: "تجربة السعد", subtitle: "سهولة الاستخدام والمظهر")

                VStack(alignment: .leading, spacing: 10) {
                    Label("سهولة القراءة", systemImage: "textformat.size")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(colorScheme == .dark ? AlSaadBrand.goldLight : AlSaadBrand.navy)

                    Button {
                        fontSizeRaw = AlSaadFontSize.large.rawValue
                        reduceMotion = true
                    } label: {
                        Label(fontSizeRaw == AlSaadFontSize.large.rawValue && reduceMotion ? "واجهة أبسط مفعّلة" : "تفعيل واجهة أبسط", systemImage: "textformat.size.larger")
                    }
                    .buttonStyle(AlSaadSecondaryButtonStyle())
                    .disabled(fontSizeRaw == AlSaadFontSize.large.rawValue && reduceMotion)

                    Picker("حجم الخط", selection: fontSizeSelection) {
                        ForEach(AlSaadFontSize.allCases) { value in
                            Text(value.title).tag(value)
                        }
                    }
                    .pickerStyle(.segmented)

                    Toggle("تقليل الحركة والمؤثرات", isOn: $reduceMotion)
                        .font(.subheadline.weight(.medium))

                    Text("تُحفظ هذه الخيارات على هذا الآيفون وتُطبّق فوراً.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                .padding(13)
                .background(
                    colorScheme == .dark ? AlSaadBrand.nightRaised : AlSaadBrand.ivory.opacity(0.7),
                    in: RoundedRectangle(cornerRadius: 16, style: .continuous)
                )

                VStack(alignment: .leading, spacing: 10) {
                    Label("مظهر السعد", systemImage: "circle.lefthalf.filled")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(colorScheme == .dark ? AlSaadBrand.goldLight : AlSaadBrand.navy)

                    Picker("مظهر السعد", selection: appearanceSelection) {
                        ForEach(AlSaadAppearanceMode.allCases) { mode in
                            Text(mode.title).tag(mode)
                        }
                    }
                    .pickerStyle(.segmented)
                }
                .padding(13)
                .background(
                    colorScheme == .dark ? AlSaadBrand.nightRaised : AlSaadBrand.ivory.opacity(0.7),
                    in: RoundedRectangle(cornerRadius: 16, style: .continuous)
                )

                SettingsAvailabilityNote(
                    icon: "globe",
                    title: "لغة الإطلاق: العربية",
                    text: "واجهة English مخفية إلى أن تكتمل ترجمة السعد كاملة حتى ما يظهر خيار غير مكتمل."
                )

                SettingsFieldLabel("المنطقة الزمنية")
                TextField("Asia/Baghdad", text: $store.timezone)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .textFieldStyle(.roundedBorder)

                privacyToggle("التخصيص", isOn: $store.personalizationEnabled)
                privacyToggle("اقتراح المساجد القريبة", isOn: $store.nearbyMosqueSuggestions)
                privacyToggle("وضع السعد الخفيف", isOn: $store.lightModeEnabled)
                privacyToggle("اقتراح المحتوى", isOn: $store.contentSuggestionsEnabled)

                Button {
                    Task { await store.saveExperience() }
                } label: {
                    saveLabel("حفظ تجربة السعد", section: "experience")
                }
                .buttonStyle(AlSaadPrimaryButtonStyle())
                .disabled(store.savingSection != nil)
            }
        }
        .listRowInsets(EdgeInsets())
        .listRowBackground(Color.clear)
    }

    private var notificationsSection: some View {
        Section {
            SettingsCard {
                SettingsSectionTitle(icon: "bell.badge.fill", title: "الإشعارات", subtitle: "التذكيرات التي تعمل فعلياً داخل السعد")

                SettingsAvailabilityNote(
                    icon: "bell.slash.fill",
                    title: "Push والبريد وSMS مؤجلة",
                    text: "لن نعرض مفاتيح تشغيل لقنوات خارجية قبل اكتمال مزودات الإرسال واختبارها واعتمادها."
                )

                privacyToggle("داخل التطبيق", isOn: $store.inAppEnabled)
                privacyToggle("تذكير القرآن", isOn: $store.quranReminders)
                privacyToggle("تذكير الحفظ", isOn: $store.memorizationReminders)
                privacyToggle("تذكير الختمة", isOn: $store.khatmahReminders)
                privacyToggle("تنبيهات الأمان", isOn: $store.securityAlerts)
                privacyToggle("إعلانات السعد", isOn: $store.announcements)
                privacyToggle("ساعات الهدوء", isOn: $store.quietHoursEnabled)

                if store.quietHoursEnabled {
                    HStack(spacing: 10) {
                        VStack(alignment: .leading, spacing: 5) {
                            SettingsFieldLabel("من")
                            TextField("22:00", text: $store.quietHoursStart)
                                .keyboardType(.numbersAndPunctuation)
                                .textFieldStyle(.roundedBorder)
                        }
                        VStack(alignment: .leading, spacing: 5) {
                            SettingsFieldLabel("إلى")
                            TextField("06:00", text: $store.quietHoursEnd)
                                .keyboardType(.numbersAndPunctuation)
                                .textFieldStyle(.roundedBorder)
                        }
                    }
                }

                Button {
                    Task { await store.saveNotifications() }
                } label: {
                    saveLabel("حفظ الإشعارات", section: "notifications")
                }
                .buttonStyle(AlSaadPrimaryButtonStyle())
                .disabled(store.savingSection != nil)
            }
        }
        .listRowInsets(EdgeInsets())
        .listRowBackground(Color.clear)
    }

    private func privacyToggle(
        _ title: String,
        subtitle: String? = nil,
        isOn: Binding<Bool>
    ) -> some View {
        Toggle(isOn: isOn) {
            VStack(alignment: .leading, spacing: 3) {
                Text(title)
                    .font(.subheadline.weight(.medium))
                if let subtitle {
                    Text(subtitle)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
        .padding(.vertical, 3)
    }

    @ViewBuilder
    private func saveLabel(_ title: String, section: String) -> some View {
        HStack {
            if store.savingSection == section { ProgressView().tint(.white) }
            Text(title)
                .fontWeight(.semibold)
        }
    }
}

private struct SettingsAvailabilityNote: View {
    @Environment(\.colorScheme) private var colorScheme
    let icon: String
    let title: String
    let text: String

    var body: some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: icon)
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 34, height: 34)
                .background(AlSaadBrand.gold.opacity(0.09), in: RoundedRectangle(cornerRadius: 10, style: .continuous))

            VStack(alignment: .leading, spacing: 3) {
                Text(title)
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                Text(text)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineSpacing(3)
            }
        }
        .padding(12)
        .background(
            colorScheme == .dark ? AlSaadBrand.nightRaised.opacity(0.8) : AlSaadBrand.ivory.opacity(0.65),
            in: RoundedRectangle(cornerRadius: 14, style: .continuous)
        )
    }
}

private struct SettingsCard<Content: View>: View {
    let content: Content

    init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            content
        }
        .padding(18)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 22, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 22, style: .continuous)
                .stroke(AlSaadBrand.gold.opacity(0.18), lineWidth: 1)
        }
        .padding(.vertical, 4)
    }
}

private struct PrivacySettingsGroup<Content: View>: View {
    @Environment(\.colorScheme) private var colorScheme
    let index: String
    let title: String
    let subtitle: String
    let content: Content

    init(
        index: String,
        title: String,
        subtitle: String,
        @ViewBuilder content: () -> Content
    ) {
        self.index = index
        self.title = title
        self.subtitle = subtitle
        self.content = content()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 13) {
            HStack(alignment: .top, spacing: 10) {
                Text(index)
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                    .frame(width: 30, height: 30)
                    .background(AlSaadBrand.gold.opacity(0.09), in: RoundedRectangle(cornerRadius: 9, style: .continuous))

                VStack(alignment: .leading, spacing: 3) {
                    Text(title)
                        .font(.subheadline.weight(.bold))
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                    Text(subtitle)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .lineSpacing(2)
                }
                Spacer(minLength: 0)
            }

            Divider().overlay(AlSaadBrand.gold.opacity(0.11))
            content
        }
        .padding(14)
        .background(
            colorScheme == .dark ? AlSaadBrand.nightRaised.opacity(0.88) : AlSaadBrand.ivory.opacity(0.58),
            in: RoundedRectangle(cornerRadius: 17, style: .continuous)
        )
        .overlay {
            RoundedRectangle(cornerRadius: 17, style: .continuous)
                .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.17 : 0.12), lineWidth: 1)
        }
    }
}

private struct SettingsSectionTitle: View {
    @Environment(\.colorScheme) private var colorScheme
    let icon: String
    let title: String
    let subtitle: String

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: icon)
                .font(.headline.weight(.semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 42, height: 42)
                .background(AlSaadBrand.emeraldDeep, in: RoundedRectangle(cornerRadius: 13, style: .continuous))

            VStack(alignment: .leading, spacing: 3) {
                Text(title)
                    .font(.headline)
                    .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                Text(subtitle)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
        }
        .padding(.bottom, 3)
    }
}

private struct SettingsFieldLabel: View {
    let title: String

    init(_ title: String) {
        self.title = title
    }

    var body: some View {
        Text(title)
            .font(.caption.weight(.semibold))
            .foregroundStyle(.secondary)
    }
}
