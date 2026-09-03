import MapKit
import SwiftUI

@MainActor
struct NearbyMosquesView: View {
    @StateObject private var store = NearbyMosqueStore()
    @StateObject private var location = NearbyLocationStore()
    @State private var radiusKm = 20
    @State private var showingAdd = false

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            ScrollView {
                VStack(spacing: 16) {
                    hero
                    locationControls

                    if !store.mosques.isEmpty {
                        mosqueMap
                    }

                    statusMessages
                    mosqueList
                }
                .padding(16)
            }
            .refreshable {
                await refreshCurrentMode()
            }
        }
        .navigationTitle("خريطة السعد")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button {
                    showingAdd = true
                } label: {
                    Label("إضافة مسجد", systemImage: "plus.circle.fill")
                }
                .tint(AlSaadBrand.emerald)
            }
        }
        .sheet(isPresented: $showingAdd) {
            AddNearbyMosqueView(store: store, seedCoordinate: location.coordinate)
        }
        .task {
            if store.mosques.isEmpty {
                await store.loadRecent()
            }
        }
        .onChange(of: location.coordinate) { _, coordinate in
            guard let coordinate else { return }
            Task {
                await store.loadNearby(coordinate: coordinate, radiusKm: radiusKm)
            }
        }
        .onChange(of: radiusKm) { _, newRadius in
            guard let coordinate = location.coordinate else { return }
            Task {
                await store.loadNearby(coordinate: coordinate, radiusKm: newRadius)
            }
        }
    }

    private var hero: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 10) {
                Image(systemName: "location.viewfinder")
                    .font(.title2.weight(.semibold))
                    .foregroundStyle(AlSaadBrand.gold)

                VStack(alignment: .leading, spacing: 2) {
                    Text("خريطة السعد")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(AlSaadBrand.gold)
                    Text("المساجد حولك، في مكان واحد")
                        .font(.title3.weight(.bold))
                }
            }

            Text("نعرض دليل المساجد المفتوح مع إضافات مجتمع السعد. إذن الموقع اختياري، وموقع جهازك لا يُحفظ كسجل شخصي.")
                .font(.subheadline)
                .foregroundStyle(.white.opacity(0.86))
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .alSaadHero()
    }

    private var locationControls: some View {
        VStack(spacing: 12) {
            HStack {
                VStack(alignment: .leading, spacing: 3) {
                    Text("البحث بالقرب منك")
                        .font(.headline)
                        .foregroundStyle(AlSaadBrand.emeraldDeep)
                    Text("الخريطة العامة تعمل مباشرة؛ نطلب الموقع فقط لترتيب الأقرب.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer()
            }

            Picker("نطاق البحث", selection: $radiusKm) {
                Text("5 كم").tag(5)
                Text("10 كم").tag(10)
                Text("20 كم").tag(20)
                Text("50 كم").tag(50)
            }
            .pickerStyle(.segmented)

            HStack(spacing: 10) {
                Button {
                    location.requestCurrentLocation()
                } label: {
                    HStack {
                        if location.locating {
                            ProgressView()
                                .tint(.white)
                        } else {
                            Image(systemName: "location.fill")
                        }
                        Text(location.locating ? "جارٍ تحديد الموقع" : "استخدم موقعي")
                    }
                }
                .buttonStyle(AlSaadPrimaryButtonStyle())
                .disabled(location.locating || store.loading)

                Button {
                    Task { await store.loadRecent() }
                } label: {
                    Image(systemName: "clock.arrow.circlepath")
                        .font(.headline)
                        .frame(minWidth: 26)
                }
                .buttonStyle(AlSaadSecondaryButtonStyle())
                .disabled(store.loading)
                .accessibilityLabel("عرض أحدث المساجد")
            }

            if !location.message.isEmpty {
                Text(location.message)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .alSaadCard()
    }

    private var mosqueMap: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Label("الخريطة", systemImage: "map.fill")
                    .font(.headline)
                    .foregroundStyle(AlSaadBrand.emeraldDeep)
                Spacer()
                if case .nearby(let radius) = store.mode {
                    Text("ضمن \(radius) كم")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(AlSaadBrand.emerald)
                }
            }

            Map(initialPosition: .automatic) {
                ForEach(store.mosques) { mosque in
                    Marker(
                        mosque.name,
                        coordinate: CLLocationCoordinate2D(
                            latitude: mosque.latitude,
                            longitude: mosque.longitude
                        )
                    )
                    .tint(mosque.isDirectory ? Color.blue : AlSaadBrand.emerald)
                }
            }
            .frame(height: 250)
            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
            .accessibilityLabel("خريطة مواقع المساجد")

            HStack(spacing: 4) {
                Text("علامات المساجد العامة من")
                Link("OpenStreetMap", destination: URL(string: "https://www.openstreetmap.org/copyright")!)
                Text("ومساهميه.")
            }
            .font(.caption2)
            .foregroundStyle(.secondary)
        }
        .alSaadCard()
    }

    @ViewBuilder
    private var statusMessages: some View {
        if store.loading {
            HStack(spacing: 10) {
                ProgressView()
                    .tint(AlSaadBrand.emerald)
                Text("جارٍ تحديث مواقع المساجد…")
                    .font(.subheadline.weight(.semibold))
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .alSaadCard()
        }

        if store.directoryUnavailable && !store.loading {
            Label("تعذر تحديث دليل المساجد العام مؤقتاً؛ إضافات السعد ما زالت متاحة.", systemImage: "wifi.exclamationmark")
                .font(.caption)
                .foregroundStyle(.secondary)
                .frame(maxWidth: .infinity, alignment: .leading)
                .alSaadCard()
        }

        if !store.errorMessage.isEmpty {
            Label(store.errorMessage, systemImage: "exclamationmark.triangle.fill")
                .font(.subheadline)
                .foregroundStyle(AlSaadBrand.danger)
                .frame(maxWidth: .infinity, alignment: .leading)
                .alSaadCard()
        } else if !store.message.isEmpty {
            Label(store.message, systemImage: "checkmark.seal.fill")
                .font(.subheadline)
                .foregroundStyle(AlSaadBrand.emeraldDeep)
                .frame(maxWidth: .infinity, alignment: .leading)
                .alSaadCard()
        }
    }

    private var mosqueList: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text(store.mode == .recent ? "دليل المساجد" : "الأقرب إليك")
                    .font(.title3.weight(.bold))
                    .foregroundStyle(AlSaadBrand.ink)
                Spacer()
                Text("\(store.mosques.count)")
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(AlSaadBrand.emerald)
            }

            if store.mosques.isEmpty && !store.loading {
                VStack(spacing: 10) {
                    Image(systemName: "building.columns")
                        .font(.system(size: 34))
                        .foregroundStyle(AlSaadBrand.gold)
                    Text("لا توجد نتائج حالياً")
                        .font(.headline)
                    Text("يمكنك إضافة مسجد تعرف موقعه ليستفيد منه أعضاء السعد.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 18)
                .alSaadCard()
            } else {
                ForEach(store.mosques) { mosque in
                    MosqueCard(
                        mosque: mosque,
                        confirming: store.confirmingIds.contains(mosque.publicId),
                        onConfirm: {
                            Task { await store.confirm(mosque) }
                        }
                    )
                }
            }
        }
    }

    private func refreshCurrentMode() async {
        if case .nearby(let radius) = store.mode, let coordinate = location.coordinate {
            await store.loadNearby(coordinate: coordinate, radiusKm: radius)
        } else {
            await store.loadRecent()
        }
    }
}

private struct MosqueCard: View {
    let mosque: NearbyMosque
    let confirming: Bool
    let onConfirm: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top, spacing: 12) {
                Image(systemName: mosque.isDirectory ? "map.fill" : mosque.communityVerified ? "checkmark.seal.fill" : "building.columns.fill")
                    .font(.title2)
                    .foregroundStyle(mosque.isDirectory ? Color.blue : mosque.communityVerified ? AlSaadBrand.emerald : AlSaadBrand.gold)
                    .frame(width: 38, height: 38)
                    .background(AlSaadBrand.ivory, in: Circle())

                VStack(alignment: .leading, spacing: 4) {
                    Text(mosque.name)
                        .font(.headline)
                        .foregroundStyle(AlSaadBrand.ink)
                    Text(mosque.locationLabel)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    if let distance = mosque.distanceLabel {
                        Text("يبعد تقريباً \(distance)")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(AlSaadBrand.emerald)
                    }
                }
                Spacer()
            }

            HStack(spacing: 8) {
                if mosque.isDirectory {
                    badge(
                        mosque.managedBySaad == true ? "راجعه السعد" : "الدليل المفتوح",
                        icon: mosque.managedBySaad == true ? "checkmark.shield.fill" : "map.fill"
                    )
                } else if mosque.communityVerified {
                    badge("موثق مجتمعياً", icon: "checkmark.shield.fill")
                } else {
                    badge("\(mosque.confirmationCount) تأكيد", icon: "person.2.fill")
                }
                if mosque.ownedByViewer {
                    badge("أنت أضفته", icon: "person.crop.circle.badge.checkmark")
                }
            }

            if let notes = mosque.notes, !notes.isEmpty {
                Text(notes)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }

            if !mosque.isDirectory && !mosque.ownedByViewer {
                Button(action: onConfirm) {
                    HStack {
                        if confirming {
                            ProgressView()
                                .tint(AlSaadBrand.emeraldDeep)
                        } else {
                            Image(systemName: mosque.confirmedByViewer ? "checkmark.circle.fill" : "checkmark.circle")
                        }
                        Text(mosque.confirmedByViewer ? "أكدت هذا الموقع" : "تأكيد صحة الموقع")
                    }
                }
                .buttonStyle(AlSaadSecondaryButtonStyle())
                .disabled(mosque.confirmedByViewer || confirming)
            }
        }
        .alSaadCard()
    }

    private func badge(_ text: String, icon: String) -> some View {
        Label(text, systemImage: icon)
            .font(.caption2.weight(.semibold))
            .foregroundStyle(AlSaadBrand.emeraldDeep)
            .padding(.horizontal, 9)
            .padding(.vertical, 6)
            .background(AlSaadBrand.gold.opacity(0.12), in: Capsule())
    }
}

@MainActor
private struct AddNearbyMosqueView: View {
    @Environment(\.dismiss) private var dismiss
    @ObservedObject var store: NearbyMosqueStore
    @StateObject private var location = NearbyLocationStore()
    @State private var draft: NearbyMosqueDraft
    @State private var validationMessage = ""

    init(store: NearbyMosqueStore, seedCoordinate: NearbyCoordinate?) {
        self.store = store
        var initialDraft = NearbyMosqueDraft()
        if let seedCoordinate {
            initialDraft.apply(seedCoordinate)
        }
        _draft = State(initialValue: initialDraft)
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("بيانات المسجد") {
                    TextField("اسم المسجد", text: $draft.name)
                        .textInputAutocapitalization(.never)
                    TextField("المدينة", text: $draft.city)
                    TextField("العنوان أو أقرب نقطة دالة", text: $draft.address)
                    TextField("رمز الدولة", text: $draft.countryCode)
                        .textInputAutocapitalization(.characters)
                        .autocorrectionDisabled()
                }

                Section("الموقع") {
                    HStack {
                        TextField("خط العرض", text: $draft.latitude)
                            .keyboardType(.numbersAndPunctuation)
                        TextField("خط الطول", text: $draft.longitude)
                            .keyboardType(.numbersAndPunctuation)
                    }

                    Button {
                        location.requestCurrentLocation()
                    } label: {
                        HStack {
                            if location.locating {
                                ProgressView()
                            } else {
                                Image(systemName: "location.fill")
                            }
                            Text(location.locating ? "جارٍ تحديد الموقع" : "ملء الإحداثيات من موقعي")
                        }
                    }
                    .disabled(location.locating)

                    Text("موقع جهازك يُستخدم فقط لملء هذه الإحداثيات عند طلبك. الذي يُحفظ هو موقع المسجد الذي ترسله، وليس سجل تحركاتك.")
                        .font(.caption)
                        .foregroundStyle(.secondary)

                    if !location.message.isEmpty {
                        Text(location.message)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                }

                Section("ملاحظات اختيارية") {
                    TextEditor(text: $draft.notes)
                        .frame(minHeight: 90)
                    Text("لا تضف أرقام هواتف أو بيانات شخصية. الحد الأقصى 500 حرف.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }

                if !validationMessage.isEmpty {
                    Section {
                        Label(validationMessage, systemImage: "exclamationmark.triangle.fill")
                            .foregroundStyle(AlSaadBrand.danger)
                    }
                } else if !store.errorMessage.isEmpty {
                    Section {
                        Label(store.errorMessage, systemImage: "exclamationmark.triangle.fill")
                            .foregroundStyle(AlSaadBrand.danger)
                    }
                }

                Section {
                    Button {
                        submit()
                    } label: {
                        HStack {
                            Spacer()
                            if store.creating {
                                ProgressView()
                            }
                            Text(store.creating ? "جارٍ الإضافة…" : "إضافة موقع المسجد")
                                .font(.headline)
                            Spacer()
                        }
                    }
                    .disabled(store.creating)
                }
            }
            .navigationTitle("إضافة مسجد")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("إلغاء") { dismiss() }
                }
            }
            .onChange(of: location.coordinate) { _, coordinate in
                guard let coordinate else { return }
                draft.apply(coordinate)
            }
        }
        .environment(\.layoutDirection, .rightToLeft)
    }

    private func submit() {
        validationMessage = ""
        do {
            let request = try draft.validatedRequest()
            Task {
                if await store.create(request) {
                    dismiss()
                }
            }
        } catch {
            validationMessage = error.localizedDescription
        }
    }
}
