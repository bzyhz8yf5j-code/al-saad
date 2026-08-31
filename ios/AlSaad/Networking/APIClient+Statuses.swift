import Foundation

extension APIClient {
    func memberStatusFeed() async throws -> [MemberStatusItem] {
        try await request(
            path: "statuses/feed",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func myMemberStatuses() async throws -> [MemberStatusItem] {
        try await request(
            path: "statuses/me",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func createMemberStatus(kind: MemberStatusKind, body: String) async throws -> MemberStatusItem {
        let payload = ["kind": kind.rawValue, "body": body]
        let data = try encoder.encode(payload)
        return try await request(
            path: "statuses",
            method: "POST",
            body: data,
            authenticated: true
        )
    }

    func createMemberStatusMedia(
        kind: MemberStatusKind,
        body: String,
        mediaData: Data,
        filename: String,
        mimeType: String
    ) async throws -> MemberStatusItem {
        let boundary = "AlSaadStoryBoundary\(UUID().uuidString.replacingOccurrences(of: "-", with: ""))"
        var multipart = Data()
        multipart.appendStatusString("--\(boundary)\r\n")
        multipart.appendStatusString("Content-Disposition: form-data; name=\"kind\"\r\n\r\n")
        multipart.appendStatusString("\(kind.rawValue)\r\n")
        multipart.appendStatusString("--\(boundary)\r\n")
        multipart.appendStatusString("Content-Disposition: form-data; name=\"body\"\r\n\r\n")
        multipart.appendStatusString("\(body)\r\n")
        multipart.appendStatusString("--\(boundary)\r\n")
        multipart.appendStatusString(
            "Content-Disposition: form-data; name=\"file\"; filename=\"\(filename)\"\r\n"
        )
        multipart.appendStatusString("Content-Type: \(mimeType)\r\n\r\n")
        multipart.append(mediaData)
        multipart.appendStatusString("\r\n--\(boundary)--\r\n")

        let data = try await perform(
            path: "statuses/media",
            method: "POST",
            body: multipart,
            authenticated: true,
            contentType: "multipart/form-data; boundary=\(boundary)"
        )
        guard
            let decoded = try? JSONDecoder().decode(APIEnvelope<MemberStatusItem>.self, from: data)
        else {
            throw APIClientError.invalidResponse
        }
        return decoded.data
    }

    func markMemberStatusViewed(publicId: String) async throws {
        _ = try await perform(
            path: "statuses/\(publicId)/view",
            method: "POST",
            body: nil,
            authenticated: true
        )
    }

    func memberStatusViewers(publicId: String) async throws -> MemberStatusViewersResponse {
        try await request(
            path: "statuses/\(publicId)/viewers",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func memberStatusMediaData(publicId: String) async throws -> Data {
        try await perform(
            path: "statuses/\(publicId)/media",
            method: "GET",
            body: nil,
            authenticated: true,
            accept: "image/*,video/*"
        )
    }

    func deleteMemberStatus(publicId: String) async throws {
        _ = try await perform(
            path: "statuses/\(publicId)",
            method: "DELETE",
            body: nil,
            authenticated: true
        )
    }
}

private extension Data {
    mutating func appendStatusString(_ value: String) {
        if let data = value.data(using: .utf8) {
            append(data)
        }
    }
}
