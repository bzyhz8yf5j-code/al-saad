import PhotosUI
import SwiftUI
import UIKit

@MainActor
struct LastingLightView: View {
    @StateObject private var store = LastingLightStore()
    @State private var section = 0
    @State private var showCreate = false

    private var memorials: [MemorialProfile] {
        section == 0 ? store.feed : store.mine
    }

    var body: some View {
        List {
            Section {
                Picker("نور باقٍ", selection: $section) {
                    Text("سحابة الذكر").tag(0)
                    Text("بطاقاتي").tag(1)
                }
                .pickerStyle(.segmented)
            }

            if !store.message.isEmpty {
                Section {
                    Text(store.message)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }

            if memorials.isEmpty && !store.loading {
                Section {
                    ContentUnavailableView(
                        section == 0 ? "لا توجد ذكريات ظاهرة بعد" : "لم تضف بطاقة ذكرى بعد",
                        systemImage: "sparkles",
                        description: Text("نور باقٍ مساحة هادئة للدعاء وقراءة الفاتحة لمن نحب.")
                    )
                }
            }

            ForEach(memorials) { memorial in
                Section {
                    MemorialCardView(memorial: memorial, store: store)
                }
            }

            if store.loading {
                Section { HStack { Spacer(); ProgressView(); Spacer() } }
            }
        }
        .navigationTitle("نور باقٍ")
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button { showCreate = true } label: { Image(systemName: "plus") }
                    .accessibilityLabel("إضافة ذكرى")
            }
        }
        .task { await store.load() }
        .refreshable { await store.load() }
        .sheet(isPresented: $showCreate) {
            CreateMemorialView(store: store)
        }
    }
}

@MainActor
private struct MemorialCardView: View {
    let memorial: MemorialProfile
    @ObservedObject var store: LastingLightStore
    @State private var showEdit = false
    @State private var showDeleteConfirmation = false

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top, spacing: 12) {
                MemorialPhotoView(photoPublicId: memorial.photoPublicId)
                VStack(alignment: .leading, spacing: 5) {
                    Text(memorial.fullName)
                        .font(.headline)
                    if let relationship = memorial.relationship, !relationship.isEmpty {
                        Text("صلة القرابة: \(relationship)")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                    if let city = memorial.city, !city.isEmpty {
                        Label(city, systemImage: "mappin")
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                    }
                    if let deathDate = memorial.deathDate {
                        Text("تاريخ الوفاة: \(String(deathDate.prefix(10)))")
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                    }
                }
                Spacer()
            }

            if let biography = memorial.biography, !biography.isEmpty {
                Text(biography)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }

            HStack {
                Label("\(memorial.fatihaCount) فاتحة", systemImage: "heart")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                Spacer()
                if memorial.fatihaRead {
                    Label("قرأت الفاتحة", systemImage: "checkmark.circle.fill")
                        .font(.caption)
                        .foregroundStyle(.green)
                } else if memorial.status == "ACTIVE" {
                    Button("قرأت الفاتحة") {
                        Task { await store.readFatiha(memorial) }
                    }
                    .buttonStyle(.borderedProminent)
                }
            }

            if memorial.ownedByViewer {
                Divider()
                HStack {
                    Button("تعديل البطاقة") { showEdit = true }
                        .buttonStyle(.borderedProminent)

                    Button(memorial.status == "ACTIVE" ? "إخفاء البطاقة" : "إعادة نشر البطاقة") {
                        Task { await store.setVisible(memorial, visible: memorial.status != "ACTIVE") }
                    }
                    .buttonStyle(.bordered)

                    Button("حذف", role: .destructive) {
                        showDeleteConfirmation = true
                    }
                    .buttonStyle(.bordered)
                }
            }
        }
        .padding(.vertical, 4)
        .sheet(isPresented: $showEdit) {
            EditMemorialView(memorial: memorial, store: store)
        }
        .confirmationDialog(
            "حذف بطاقة الذكرى؟",
            isPresented: $showDeleteConfirmation,
            titleVisibility: .visible
        ) {
            Button("حذف البطاقة نهائياً", role: .destructive) {
                Task { _ = await store.delete(memorial) }
            }
            Button("إلغاء", role: .cancel) {}
        } message: {
            Text("لا يمكن التراجع عن الحذف.")
        }
    }
}

@MainActor
private struct MemorialPhotoView: View {
    let photoPublicId: String?
    @State private var image: UIImage?

    var body: some View {
        Group {
            if let image {
                Image(uiImage: image)
                    .resizable()
                    .scaledToFill()
            } else {
                Image(systemName: "sparkles")
                    .font(.title2)
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
        .frame(width: 84, height: 96)
        .background(Color(.secondarySystemGroupedBackground))
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        .task(id: photoPublicId) {
            guard let photoPublicId else { return }
            if let data = try? await APIClient.shared.memorialPhotoData(photoPublicId: photoPublicId) {
                image = UIImage(data: data)
            }
        }
    }
}

@MainActor
private struct CreateMemorialView: View {
    @ObservedObject var store: LastingLightStore
    @Environment(\.dismiss) private var dismiss
    @State private var fullName = ""
    @State private var includeDeathDate = false
    @State private var deathDate = Date()
    @State private var relationship = ""
    @State private var city = ""
    @State private var biography = ""
    @State private var photoSelection: PhotosPickerItem?
    @State private var photoData: Data?
    @State private var preview: UIImage?
    @State private var saving = false
    @State private var localMessage = ""

    var body: some View {
        NavigationStack {
            Form {
                Section("بطاقة الذكرى") {
                    TextField("اسم المتوفى", text: $fullName)
                    Toggle("إضافة تاريخ الوفاة", isOn: $includeDeathDate)
                    if includeDeathDate {
                        DatePicker(
                            "تاريخ الوفاة",
                            selection: $deathDate,
                            in: ...Date(),
                            displayedComponents: .date
                        )
                    }
                    TextField("صلته بك — اختياري", text: $relationship)
                    TextField("المدينة — اختياري", text: $city)
                    TextField("نبذة طيبة عنه — اختياري", text: $biography, axis: .vertical)
                        .lineLimit(3...7)
                }

                Section("صورة الذكرى") {
                    if let preview {
                        Image(uiImage: preview)
                            .resizable()
                            .scaledToFit()
                            .frame(maxHeight: 220)
                            .clipShape(RoundedRectangle(cornerRadius: 16))
                    }
                    PhotosPicker(selection: $photoSelection, matching: .images) {
                        Label(preview == nil ? "اختيار صورة" : "تغيير الصورة", systemImage: "photo")
                    }
                    if preview != nil {
                        Button("إزالة الصورة", role: .destructive) {
                            photoSelection = nil
                            photoData = nil
                            preview = nil
                        }
                    }
                    Text("الصورة اختيارية، تُضغط إلى JPEG وتبقى محمية داخل السعد، بحد أقصى 5MB.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }

                if !localMessage.isEmpty {
                    Section { Text(localMessage).font(.footnote).foregroundStyle(.secondary) }
                }
            }
            .navigationTitle("ذكرى جديدة")
            .navigationBarTitleDisplayMode(.inline)
            .onChange(of: photoSelection?.itemIdentifier) { _, _ in
                guard let item = photoSelection else { return }
                Task { await importPhoto(item) }
            }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("إلغاء") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(saving ? "جارٍ الحفظ…" : "حفظ") {
                        Task { await save() }
                    }
                    .disabled(saving || fullName.trimmingCharacters(in: .whitespacesAndNewlines).count < 2)
                }
            }
        }
    }

    private func importPhoto(_ item: PhotosPickerItem) async {
        localMessage = ""
        do {
            guard let original = try await item.loadTransferable(type: Data.self),
                  let image = UIImage(data: original),
                  let jpeg = image.jpegData(compressionQuality: 0.82)
            else {
                localMessage = "تعذر قراءة الصورة المختارة."
                return
            }
            guard jpeg.count <= 5 * 1024 * 1024 else {
                localMessage = "الصورة كبيرة جداً بعد الضغط. اختر صورة أصغر من 5MB."
                return
            }
            photoData = jpeg
            preview = UIImage(data: jpeg)
        } catch {
            localMessage = error.localizedDescription
        }
    }

    private func save() async {
        saving = true
        localMessage = ""
        let date = includeDeathDate ? Self.dateFormatter.string(from: deathDate) : nil
        let ok = await store.create(
            fullName: fullName,
            deathDate: date,
            relationship: relationship,
            city: city,
            biography: biography,
            jpegData: photoData
        )
        saving = false
        if ok { dismiss() } else { localMessage = store.message }
    }

    private static let dateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.calendar = Calendar(identifier: .gregorian)
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = TimeZone(identifier: "Asia/Baghdad")
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter
    }()
}


@MainActor
private struct EditMemorialView: View {
    let memorial: MemorialProfile
    @ObservedObject var store: LastingLightStore
    @Environment(\.dismiss) private var dismiss
    @State private var fullName: String
    @State private var includeDeathDate: Bool
    @State private var deathDate: Date
    @State private var relationship: String
    @State private var city: String
    @State private var biography: String
    @State private var photoSelection: PhotosPickerItem?
    @State private var photoData: Data?
    @State private var preview: UIImage?
    @State private var saving = false
    @State private var localMessage = ""

    init(memorial: MemorialProfile, store: LastingLightStore) {
        self.memorial = memorial
        self.store = store
        _fullName = State(initialValue: memorial.fullName)
        _includeDeathDate = State(initialValue: memorial.deathDate != nil)
        let parsedDate = memorial.deathDate
            .flatMap { Self.dateFormatter.date(from: String($0.prefix(10))) } ?? Date()
        _deathDate = State(initialValue: parsedDate)
        _relationship = State(initialValue: memorial.relationship ?? "")
        _city = State(initialValue: memorial.city ?? "")
        _biography = State(initialValue: memorial.biography ?? "")
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("تعديل بطاقة الذكرى") {
                    TextField("اسم المتوفى", text: $fullName)
                    Toggle("إضافة تاريخ الوفاة", isOn: $includeDeathDate)
                    if includeDeathDate {
                        DatePicker(
                            "تاريخ الوفاة",
                            selection: $deathDate,
                            in: ...Date(),
                            displayedComponents: .date
                        )
                    }
                    TextField("صلة القرابة — اختياري", text: $relationship)
                    TextField("المدينة — اختياري", text: $city)
                    TextField("نبذة طيبة — اختياري", text: $biography, axis: .vertical)
                        .lineLimit(3...7)
                }

                Section("استبدال الصورة") {
                    if let preview {
                        Image(uiImage: preview)
                            .resizable()
                            .scaledToFit()
                            .frame(maxHeight: 220)
                            .clipShape(RoundedRectangle(cornerRadius: 16))
                    }
                    PhotosPicker(selection: $photoSelection, matching: .images) {
                        Label("اختيار صورة جديدة", systemImage: "photo")
                    }
                    Text("إذا لم تختر صورة جديدة تبقى الصورة الحالية كما هي.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }

                if !localMessage.isEmpty {
                    Section { Text(localMessage).font(.footnote).foregroundStyle(.secondary) }
                }
            }
            .navigationTitle("تعديل البطاقة")
            .navigationBarTitleDisplayMode(.inline)
            .onChange(of: photoSelection?.itemIdentifier) { _, _ in
                guard let item = photoSelection else { return }
                Task { await importPhoto(item) }
            }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("إلغاء") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(saving ? "جارٍ الحفظ…" : "حفظ") {
                        Task { await save() }
                    }
                    .disabled(saving || fullName.trimmingCharacters(in: .whitespacesAndNewlines).count < 2)
                }
            }
        }
    }

    private func importPhoto(_ item: PhotosPickerItem) async {
        localMessage = ""
        do {
            guard let original = try await item.loadTransferable(type: Data.self),
                  let image = UIImage(data: original),
                  let jpeg = image.jpegData(compressionQuality: 0.82)
            else {
                localMessage = "تعذر قراءة الصورة المختارة."
                return
            }
            guard jpeg.count <= 5 * 1024 * 1024 else {
                localMessage = "الصورة كبيرة جداً بعد الضغط. اختر صورة أصغر من 5MB."
                return
            }
            photoData = jpeg
            preview = UIImage(data: jpeg)
        } catch {
            localMessage = error.localizedDescription
        }
    }

    private func save() async {
        saving = true
        localMessage = ""
        let date = includeDeathDate ? Self.dateFormatter.string(from: deathDate) : nil
        let ok = await store.update(
            memorial,
            fullName: fullName,
            deathDate: date,
            relationship: relationship,
            city: city,
            biography: biography,
            jpegData: photoData
        )
        saving = false
        if ok { dismiss() } else { localMessage = store.message }
    }

    private static let dateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.calendar = Calendar(identifier: .gregorian)
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = TimeZone(identifier: "Asia/Baghdad")
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter
    }()
}
