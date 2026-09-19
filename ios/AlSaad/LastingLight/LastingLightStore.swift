import Combine
import Foundation

@MainActor
final class LastingLightStore: ObservableObject {
    @Published private(set) var feed: [MemorialProfile] = []
    @Published private(set) var mine: [MemorialProfile] = []
    @Published private(set) var loading = false
    @Published var message = ""

    private let api: APIClient

    init(api: APIClient = .shared) {
        self.api = api
    }

    func load() async {
        guard !loading else { return }
        loading = true
        message = ""
        defer { loading = false }
        do {
            async let feedValues = api.memorialFeed()
            async let mineValues = api.myMemorials()
            let (loadedFeed, loadedMine) = try await (feedValues, mineValues)
            feed = loadedFeed
            mine = loadedMine
        } catch {
            message = error.localizedDescription
        }
    }

    func create(
        fullName: String,
        deathDate: String?,
        relationship: String,
        city: String,
        biography: String,
        jpegData: Data?
    ) async -> Bool {
        let cleanName = fullName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard (2...200).contains(cleanName.count) else {
            message = "اسم المتوفى يجب أن يكون بين حرفين و200 حرف."
            return false
        }
        guard relationship.count <= 100, city.count <= 100, biography.count <= 1500 else {
            message = "أحد حقول بطاقة الذكرى أطول من الحد المسموح."
            return false
        }
        if let jpegData, jpegData.count > 5 * 1024 * 1024 {
            message = "صورة الذكرى يجب ألا تتجاوز 5MB."
            return false
        }

        do {
            let photoPublicId: String?
            if let jpegData {
                photoPublicId = try await api.uploadMemorialPhoto(jpegData: jpegData).publicId
            } else {
                photoPublicId = nil
            }
            _ = try await api.createMemorial(
                fullName: cleanName,
                deathDate: deathDate,
                relationship: relationship,
                city: city,
                biography: biography,
                photoPublicId: photoPublicId
            )
            await load()
            message = "أضيفت الذكرى إلى «نور باقٍ». رحم الله فقيدكم."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    func update(
        _ memorial: MemorialProfile,
        fullName: String,
        deathDate: String?,
        relationship: String,
        city: String,
        biography: String,
        jpegData: Data?
    ) async -> Bool {
        guard memorial.ownedByViewer else { return false }
        let cleanName = fullName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard (2...200).contains(cleanName.count) else {
            message = "اسم المتوفى يجب أن يكون بين حرفين و200 حرف."
            return false
        }
        do {
            let photoPublicId: String?
            if let jpegData {
                photoPublicId = try await api.uploadMemorialPhoto(jpegData: jpegData).publicId
            } else {
                photoPublicId = nil
            }
            _ = try await api.updateMemorial(
                publicId: memorial.publicId,
                fullName: cleanName,
                deathDate: deathDate,
                relationship: relationship,
                city: city,
                biography: biography,
                photoPublicId: photoPublicId
            )
            await load()
            message = "تم تحديث بطاقة الذكرى."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    func delete(_ memorial: MemorialProfile) async -> Bool {
        guard memorial.ownedByViewer else { return false }
        do {
            try await api.deleteMemorial(publicId: memorial.publicId)
            await load()
            message = "تم حذف بطاقة الذكرى."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    func update(
        _ memorial: MemorialProfile,
        fullName: String,
        deathDate: String?,
        relationship: String,
        city: String,
        biography: String,
        jpegData: Data?
    ) async -> Bool {
        guard memorial.ownedByViewer else { return false }
        let cleanName = fullName.trimmingCharacters(in: .whitespacesAndNewlines)
        guard (2...200).contains(cleanName.count) else {
            message = "اسم المتوفى يجب أن يكون بين حرفين و200 حرف."
            return false
        }

        do {
            let photoPublicId: String?
            if let jpegData {
                photoPublicId = try await api.uploadMemorialPhoto(jpegData: jpegData).publicId
            } else {
                photoPublicId = nil
            }
            _ = try await api.updateMemorial(
                publicId: memorial.publicId,
                fullName: cleanName,
                deathDate: deathDate,
                relationship: relationship,
                city: city,
                biography: biography,
                photoPublicId: photoPublicId
            )
            await load()
            message = "تم تحديث بطاقة الذكرى."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    func delete(_ memorial: MemorialProfile) async {
        guard memorial.ownedByViewer else { return }
        do {
            let result = try await api.deleteMemorial(publicId: memorial.publicId)
            if result.deleted {
                await load()
                message = "تم حذف بطاقة الذكرى."
            }
        } catch {
            message = error.localizedDescription
        }
    }

    func readFatiha(_ memorial: MemorialProfile) async {
        do {
            _ = try await api.readMemorialFatiha(publicId: memorial.publicId)
            await load()
            message = "تقبّل الله قراءتك ورحم الميت رحمة واسعة."
        } catch {
            message = error.localizedDescription
        }
    }

    func setVisible(_ memorial: MemorialProfile, visible: Bool) async {
        guard memorial.ownedByViewer else { return }
        do {
            _ = try await api.updateMemorialStatus(
                publicId: memorial.publicId,
                status: visible ? "ACTIVE" : "HIDDEN"
            )
            await load()
            message = visible
                ? "أُعيدت بطاقة الذكرى إلى «نور باقٍ»."
                : "أُخفيت بطاقة الذكرى عن السحابة وبقيت محفوظة في حسابك."
        } catch {
            message = error.localizedDescription
        }
    }
}
