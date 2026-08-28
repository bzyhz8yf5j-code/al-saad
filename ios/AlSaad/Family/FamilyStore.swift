import Combine
import Foundation

@MainActor
final class FamilyStore: ObservableObject {
    @Published private(set) var families: [FamilySummary] = []
    @Published private(set) var invitations: [FamilyInvitation] = []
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
            async let familyValues = api.families()
            async let invitationValues = api.familyInvitations()
            let (loadedFamilies, loadedInvitations) = try await (familyValues, invitationValues)
            families = loadedFamilies
            invitations = loadedInvitations
        } catch {
            message = error.localizedDescription
        }
    }

    func create(name: String, description: String) async -> Bool {
        let cleanName = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard (2...120).contains(cleanName.count) else {
            message = "اسم مساحة الأسرة يجب أن يكون بين حرفين و120 حرفاً."
            return false
        }
        guard description.count <= 1000 else {
            message = "وصف الأسرة يجب ألا يتجاوز 1000 حرف."
            return false
        }
        do {
            _ = try await api.createFamily(name: cleanName, description: description)
            await load()
            message = "تم إنشاء مساحة الأسرة."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    func respond(_ invitation: FamilyInvitation, accept: Bool) async {
        do {
            _ = try await api.respondToFamilyInvitation(publicId: invitation.publicId, accept: accept)
            await load()
            message = accept ? "تم الانضمام إلى \(invitation.family.name)." : "تم رفض دعوة الأسرة."
        } catch {
            message = error.localizedDescription
        }
    }
}

@MainActor
final class FamilyDetailStore: ObservableObject {
    @Published private(set) var detail: FamilyDetail?
    @Published private(set) var loading = false
    @Published var message = ""

    let familyPublicId: String
    private let api: APIClient

    init(familyPublicId: String, api: APIClient = .shared) {
        self.familyPublicId = familyPublicId
        self.api = api
    }

    func load() async {
        guard !loading else { return }
        loading = true
        defer { loading = false }
        do {
            detail = try await api.family(publicId: familyPublicId)
        } catch {
            message = error.localizedDescription
        }
    }

    func invite(member: MemberSearchResult) async {
        do {
            let result = try await api.inviteMemberToFamily(
                familyPublicId: familyPublicId,
                memberPublicId: member.publicId
            )
            message = result.duplicate
                ? "الدعوة إلى \(member.displayName) موجودة مسبقاً."
                : "أُرسلت الدعوة إلى \(member.displayName)."
        } catch {
            message = error.localizedDescription
        }
    }

    func setTodayWird(title: String, body: String) async -> Bool {
        let cleanTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanBody = body.trimmingCharacters(in: .whitespacesAndNewlines)
        guard (2...150).contains(cleanTitle.count), (2...1000).contains(cleanBody.count) else {
            message = "عنوان الورد من 2 إلى 150 حرفاً، والنص من 2 إلى 1000 حرف."
            return false
        }
        do {
            _ = try await api.setFamilyTodayWird(
                familyPublicId: familyPublicId,
                title: cleanTitle,
                body: cleanBody
            )
            await load()
            message = "تم حفظ ورد الأسرة لليوم."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    func completeTodayWird() async {
        guard let wird = detail?.todayWird else { return }
        do {
            _ = try await api.completeFamilyWird(
                familyPublicId: familyPublicId,
                wirdPublicId: wird.publicId
            )
            await load()
            message = "تقبّل الله وردك. تم تسجيل الإنجاز."
        } catch {
            message = error.localizedDescription
        }
    }

    func updateReminder(enabled: Bool, time: String) async -> Bool {
        let cleanTime = time.trimmingCharacters(in: .whitespacesAndNewlines)
        if enabled && cleanTime.range(of: #"^(?:[01]\d|2[0-3]):[0-5]\d$"#.replacingOccurrences(of: "\\\\d", with: "\\d"), options: .regularExpression) == nil {
            message = "وقت التنبيه يجب أن يكون بصيغة HH:mm مثل 20:30."
            return false
        }
        do {
            _ = try await api.updateFamilyReminder(
                familyPublicId: familyPublicId,
                enabled: enabled,
                time: enabled ? cleanTime : nil
            )
            await load()
            message = enabled ? "تم حفظ تنبيه الأسرة." : "تم إيقاف تنبيه الأسرة."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }
}
