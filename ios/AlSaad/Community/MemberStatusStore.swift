import Combine
import Foundation

@MainActor
final class MemberStatusStore: ObservableObject {
    @Published private(set) var mine: [MemberStatusItem] = []
    @Published private(set) var feed: [MemberStatusItem] = []
    @Published var loading = false
    @Published var saving = false
    @Published var message = ""

    private let api: APIClient

    init(api: APIClient = .shared) {
        self.api = api
    }

    var groups: [MemberStatusGroup] {
        let active = activeOnly(feed)
        var order: [String] = []
        var buckets: [String: [MemberStatusItem]] = [:]
        for item in active {
            if buckets[item.author.publicId] == nil {
                order.append(item.author.publicId)
            }
            buckets[item.author.publicId, default: []].append(item)
        }
        return order.compactMap { publicId in
            guard let items = buckets[publicId], let first = items.first else { return nil }
            return MemberStatusGroup(
                author: first.author,
                statuses: items.sorted { ($0.createdDate ?? .distantPast) < ($1.createdDate ?? .distantPast) }
            )
        }
    }

    var activeMine: [MemberStatusItem] {
        activeOnly(mine)
    }

    func load() async {
        guard !loading else { return }
        loading = true
        message = ""
        defer { loading = false }
        do {
            async let mineRequest = api.myMemberStatuses()
            async let feedRequest = api.memberStatusFeed()
            let (mineResult, feedResult) = try await (mineRequest, feedRequest)
            mine = activeOnly(mineResult)
            feed = activeOnly(feedResult)
        } catch {
            message = error.localizedDescription
        }
    }

    @discardableResult
    func create(kind: MemberStatusKind, body: String) async -> Bool {
        let trimmed = body.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, trimmed.count <= 600, !saving else { return false }
        saving = true
        message = ""
        defer { saving = false }
        do {
            let created = try await api.createMemberStatus(kind: kind, body: trimmed)
            mine = activeOnly((mine + [created]).sorted { ($0.createdDate ?? .distantPast) < ($1.createdDate ?? .distantPast) })
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }

    func remove(_ item: MemberStatusItem) async {
        do {
            try await api.deleteMemberStatus(publicId: item.publicId)
            mine.removeAll { $0.publicId == item.publicId }
        } catch {
            message = error.localizedDescription
        }
    }

    private func activeOnly(_ values: [MemberStatusItem]) -> [MemberStatusItem] {
        let now = Date()
        return values.filter { item in
            guard let expires = item.expiresDate else { return true }
            return expires > now
        }
    }
}
