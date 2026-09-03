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

    func load() async {
        guard !loading else { return }
        loading = true
        message = ""
        defer { loading = false }
        do {
            let page = try await api.directMessages(conversationPublicId: conversation.publicId)
            messages = page.messages
            try? await api.markConversationRead(conversationPublicId: conversation.publicId)
            await refreshPresence()
        } catch {
            message = error.localizedDescription
        }
    }

    func refreshPresence() async {
        try? await api.messagingHeartbeat()
        presence = try? await api.conversationPresence(conversationPublicId: conversation.publicId)
    }

    func send() async {
        let clean = draft.trimmingCharacters(in: .whitespacesAndNewlines)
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
        message = ""
        defer { sending = false }
        do {
            let sent = try await api.sendDirectMessage(
                conversationPublicId: conversation.publicId,
                text: clean
            )
            messages.append(sent)
            draft = ""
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
            messages.append(sent)
            await refreshPresence()
            return true
        } catch {
            message = error.localizedDescription
            return false
        }
    }
}
