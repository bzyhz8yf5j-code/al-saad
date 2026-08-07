import SwiftUI

@MainActor
struct PrayerSettingsEditorView: View {
    @EnvironmentObject private var store: PrayerStore
    @Environment(\.dismiss) private var dismiss
    @StateObject private var location = LocationPermissionStore()

    @State private var loaded = false
    @State private var localMessage = ""
    @State private var locationMode = "CITY"
    @State private var city = "بغداد"
    @State private var calculationMethod = "IRAQ_DEFAULT"
    @State private var madhab = "STANDARD"
    @State private var alertMode = "AT_TIME"
    @State private var minutesBefore = 10
    @State private var soundMode = "GENTLE"
    @State private var respectQuietHours = false
    @State private var fajrEnabled = true
    @State private var dhuhrEnabled = true
    @State private var asrEnabled = true
    @State private var maghribEnabled = true
    @State private var ishaEnabled = true
    @State private var sunriseEnabled = false
    @State private var nightPrayerEnabled = false
    @State private var existingLatitude: Double?
    @State private var existingLongitude: Double?

    private let cities = [
        "بغداد", "الرمادي", "الفلوجة", "الموصل", "أربيل", "كركوك",
        "النجف", "كربلاء", "البصرة", "السليمانية", "الناصرية", "الحلة"
    ]

    var body: some View {
        Form {
            Section("المكان") {
                Picker("تحديد المكان", selection: $locationMode) {
                    Text("مدينة أختارها").tag("CITY")
                    Text("موقع الجهاز بعد الإذن").tag("DEVICE")
                }

                Picker("المدينة الاحتياطية", selection: $city) {
                    ForEach(cities, id: \.self) { Text($0).tag($0) }
                }

                if locationMode == "DEVICE" {
                    Button {
                        location.requestCurrentLocation()
                    } label: {
                        Label(
                            location.locating ? "جارٍ تحديد الموقع…" : "السماح بالموقع وتحديثه",
                            systemImage: "location.fill"
                        )
                    }
                    .disabled(location.locating)

                    if let coordinate = location.coordinate {
                        Text("موقع تقريبي: \(coordinate.latitude, specifier: "%.3f")، \(coordinate.longitude, specifier: "%.3f")")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    } else if existingLatitude != nil, existingLongitude != nil {
                        Text("يوجد موقع محفوظ في حسابك. لن يتغير إلا عند منح الإذن والحفظ.")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }

                    if !location.message.isEmpty {
                        Text(location.message)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                }
            }

            Section("الحساب") {
                Picker("طريقة حساب المواقيت", selection: $calculationMethod) {
                    Text("إعداد السعد للعراق").tag("IRAQ_DEFAULT")
                    Text("رابطة العالم الإسلامي").tag("MUSLIM_WORLD_LEAGUE")
                    Text("أم القرى").tag("UMM_AL_QURA")
                    Text("الهيئة المصرية").tag("EGYPTIAN")
                    Text("كراتشي").tag("KARACHI")
                }

                Picker("حساب صلاة العصر", selection: $madhab) {
                    Text("الطريقة القياسية").tag("STANDARD")
                    Text("الطريقة الحنفية").tag("HANAFI")
                }
            }

            Section("التنبيه") {
                Picker("موعد التنبيه", selection: $alertMode) {
                    Text("عند دخول الوقت").tag("AT_TIME")
                    Text("قبل دخول الوقت").tag("BEFORE")
                    Text("قبل الوقت وعند دخوله").tag("BOTH")
                }

                if alertMode != "AT_TIME" {
                    Stepper("قبل الصلاة بـ \(minutesBefore) دقيقة", value: $minutesBefore, in: 1...60)
                }

                Picker("نوع التنبيه", selection: $soundMode) {
                    Text("تنبيه هادئ").tag("GENTLE")
                    Text("الأذان عند اعتماد الصوت والحقوق").tag("ADHAN")
                }

                Toggle("احترام ساعات الهدوء", isOn: $respectQuietHours)
            }

            Section("الصلوات") {
                Toggle("الفجر", isOn: $fajrEnabled)
                Toggle("الظهر", isOn: $dhuhrEnabled)
                Toggle("العصر", isOn: $asrEnabled)
                Toggle("المغرب", isOn: $maghribEnabled)
                Toggle("العشاء", isOn: $ishaEnabled)
                Toggle("الشروق", isOn: $sunriseEnabled)
                Toggle("قيام الليل", isOn: $nightPrayerEnabled)
            }

            if !localMessage.isEmpty || !store.message.isEmpty {
                Section {
                    Text(localMessage.isEmpty ? store.message : localMessage)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }

            Section {
                Button {
                    Task { await save() }
                } label: {
                    HStack {
                        Spacer()
                        if store.loading { ProgressView() }
                        Text(store.loading ? "جارٍ الحفظ…" : "حفظ وتحديث المنبّه")
                            .fontWeight(.semibold)
                        Spacer()
                    }
                }
                .disabled(store.loading)
            }
        }
        .navigationTitle("إعدادات الصلاة")
        .navigationBarTitleDisplayMode(.inline)
        .task {
            if store.settings == nil { await store.load() }
            loadFromStoreOnce()
        }
    }

    private func loadFromStoreOnce() {
        guard !loaded, let settings = store.settings else { return }
        loaded = true
        locationMode = settings.locationMode
        city = settings.city ?? "بغداد"
        calculationMethod = settings.calculationMethod
        madhab = settings.madhab
        alertMode = settings.alertMode
        minutesBefore = settings.minutesBefore
        soundMode = settings.soundMode
        respectQuietHours = settings.respectQuietHours
        fajrEnabled = settings.fajrEnabled
        dhuhrEnabled = settings.dhuhrEnabled
        asrEnabled = settings.asrEnabled
        maghribEnabled = settings.maghribEnabled
        ishaEnabled = settings.ishaEnabled
        sunriseEnabled = settings.sunriseEnabled
        nightPrayerEnabled = settings.nightPrayerEnabled
        existingLatitude = settings.latitude
        existingLongitude = settings.longitude
    }

    private func save() async {
        localMessage = ""
        let selectedLatitude = location.coordinate?.latitude ?? existingLatitude
        let selectedLongitude = location.coordinate?.longitude ?? existingLongitude
        let usesDevice = locationMode == "DEVICE"

        if usesDevice && (selectedLatitude == nil || selectedLongitude == nil) {
            localMessage = "اسمح بالموقع مرة واحدة أو اختر المدينة اليدوية قبل الحفظ."
            return
        }

        let update = PrayerSettingsUpdate(
            locationMode: locationMode,
            city: city,
            countryCode: "IQ",
            latitude: usesDevice ? selectedLatitude : nil,
            longitude: usesDevice ? selectedLongitude : nil,
            timezone: TimeZone.current.identifier,
            locationConsent: usesDevice,
            calculationMethod: calculationMethod,
            madhab: madhab,
            alertMode: alertMode,
            minutesBefore: minutesBefore,
            soundMode: soundMode,
            respectQuietHours: respectQuietHours,
            fajrEnabled: fajrEnabled,
            dhuhrEnabled: dhuhrEnabled,
            asrEnabled: asrEnabled,
            maghribEnabled: maghribEnabled,
            ishaEnabled: ishaEnabled,
            sunriseEnabled: sunriseEnabled,
            nightPrayerEnabled: nightPrayerEnabled
        )

        if await store.save(update) {
            dismiss()
        }
    }
}
