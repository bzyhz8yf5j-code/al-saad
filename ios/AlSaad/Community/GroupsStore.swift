import Combine
import Foundation

@MainActor
final class GroupsStore: ObservableObject {
    @Published private(set) var groups: [MemberGroupSummary] = []
    @Published private(set) var invitations: [GroupInvitation] = []
    @Published var loading = false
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
            async let groupValues = api.memberGroups()
            async let invitationValues = api.incomingGroupInvitations()
            let (loadedGroups, loadedInvitations) = try await (groupValues, invitationValues)
            groups = loadedGroups
            invitations = loadedInvitations
        } catch {
            message = error.localizedDescription
        }
    }

    func create(name: String, description: String) async -> Bool {
        let cleanName = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard cleanName.count >= 2 else {
            message = "اسم المجموعة يجب أن يحتوي على حرفين على الأقل."
            return false
        }
        do {
            _ = try await api.createMemberGroup(name: cleanName, description: description)
            await load()
            message = "تم إنشاء المجموعة."
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    func accept(_ invitation: GroupInvitation) async {
        do {
            _ = try await api.acceptGroupInvitation(publicId: invitation.publicId)
            await load()
            message = "تم قبول الدعوة إلى \(invitation.group.name)."
        } catch {
            message = error.localizedDescription
        }
    }

    func decline(_ invitation: GroupInvitation) async {
        do {
            _ = try await api.declineGroupInvitation(publicId: invitation.publicId)
            await load()
            message = "تم رفض الدعوة."
        } catch {
            message = error.localizedDescription
        }
    }
}
