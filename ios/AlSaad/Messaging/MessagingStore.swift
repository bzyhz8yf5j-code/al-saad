import Combine
import Foundation

@MainActor
final class MessagingStore: ObservableObject {
    @Published private(set) var conversations: [DirectConversation] = []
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
            let page = try await api.conversations()
            conversations = page.results
            if conversations.isEmpty {
                message = "لا توجد محادثات بعد. يمكنك بدء محادثة من ملف عضو يسمح بالرسائل."
            }
        } catch {
            message = error.localizedDescription
        }
    }
}

@MainActor
final class ChatStore: ObservableObject {
    let conversation: DirectConversation
    private var messageRevision = 0

    @Published private(set) var messages: [DirectMessage] = []
    @Published private(set) var presence: MemberPresence?
    @Published private(set) var loading = false
    @Published private(set) var sending = false
    @Published var draft = ""
    @Published var message = ""

    private let api: APIClient

    init(conversation: DirectConversation, api: APIClient = .shared) {
        self.conversation = conversation
        self.api = api
    }

    var canSend: Bool {
        (conversation.canSend ?? true) && conversation.relationshipBlocked != true
    }

    func load(quiet: Bool = false) async {
        guard !loading && !sending && !Task.isCancelled else { return }
        loading = true
        let revision = messageRevision
        if !quiet { message = "" }
        defer { loading = false }
        do {
            let page = try await api.directMessages(conversationPublicId: conversation.publicId)
            guard !Task.isCancelled, !sending, revision == messageRevision else { return }
            messages = page.messages
            if !quiet || page.messages.contains(where: { !$0.sentByMe && $0.readAt == nil && $0.isDeleted != true }) {
                try? await api.markConversationRead(conversationPublicId: conversation.publicId)
            }
            await refreshPresence()
        } catch {
            if !quiet && !Task.isCancelled { message = error.localizedDescription }
        }
    }

    func refreshPresence() async {
        try? await api.messagingHeartbeat()
        presence = try? await api.conversationPresence(conversationPublicId: conversation.publicId)
    }

    func send() async {
        guard !sending else { return }
        let submittedDraft = draft
        let clean = submittedDraft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard canSend else {
            message = "إرسال الرسائل غير متاح لهذه المحادثة حالياً."
            return
        }
        guard !clean.isEmpty else { return }
        guard clean.count <= 4000 else {
            message = "الرسالة أطول من الحد المسموح."
            return
        }
        sending = true
        messageRevision += 1
        message = ""
        defer { sending = false }
        do {
            let sent = try await api.sendDirectMessage(
                conversationPublicId: conversation.publicId,
                text: clean
            )
            if !messages.contains(where: { $0.publicId == sent.publicId }) {
                messages.append(sent)
            }
            if draft == submittedDraft { draft = "" }
            await refreshPresence()
        } catch {
            message = error.localizedDescription
        }
    }

    func sendVoice(url: URL, duration: TimeInterval) async -> Bool {
        guard canSend else {
            message = "إرسال الرسائل غير متاح لهذه المحادثة حالياً."
            return false
        }
        guard !sending else { return false }
        sending = true
        messageRevision += 1
        message = ""
        defer { sending = false }
        do {
            let data = try Data(contentsOf: url)
            guard !data.isEmpty else {
                message = "التسجيل الصوتي فارغ."
                return false
            }
            let sent = try await api.sendDirectVoiceMessage(
                conversationPublicId: conversation.publicId,
                audioData: data,
                mimeType: "audio/mp4",
                durationMs: min(max(Int(duration * 1000), 0), 300_000)
            )
            if !messages.contains(where: { $0.publicId == sent.publicId }) {
                messages.append(sent)
            }
            await refreshPresence()
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }
}
