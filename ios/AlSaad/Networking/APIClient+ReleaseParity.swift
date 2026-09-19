import Foundation

extension APIClient {
    func families() async throws -> [FamilySummary] {
        try await request(path: "families", method: "GET", body: nil, authenticated: true)
    }

    func familyInvitations() async throws -> [FamilyInvitation] {
        try await request(path: "families/invitations", method: "GET", body: nil, authenticated: true)
    }

    func family(publicId: String) async throws -> FamilyDetail {
        try await request(
            path: "families/\(releasePath(publicId))",
            method: "GET",
            body: nil,
            authenticated: true
        )
    }

    func createFamily(name: String, description: String) async throws -> FamilyDetail {
        let cleanDescription = description.trimmingCharacters(in: .whitespacesAndNewlines)
        let payload: [String: Any] = [
            "name": name.trimmingCharacters(in: .whitespacesAndNewlines),
            "description": cleanDescription.isEmpty ? NSNull() : cleanDescription
        ]
        return try await request(
            path: "families",
            method: "POST",
            body: try JSONSerialization.data(withJSONObject: payload),
            authenticated: true
        )
    }

    func respondToFamilyInvitation(publicId: String, accept: Bool) async throws -> FamilyInvitationResponse {
        try await request(
            path: "families/invitations/\(releasePath(publicId))/\(accept ? "accept" : "decline")",
            method: "POST",
            body: nil,
            authenticated: true
        )
    }

    func inviteMemberToFamily(familyPublicId: String, memberPublicId: String) async throws -> FamilyInviteResult {
        try await request(
            path: "families/\(releasePath(familyPublicId))/invitations/\(releasePath(memberPublicId))",
            method: "POST",
            body: nil,
            authenticated: true
        )
    }

    func setFamilyTodayWird(familyPublicId: String, title: String, body text: String) async throws -> FamilyWirdMutation {
        let payload = try encoder.encode([
            "title": title.trimmingCharacters(in: .whitespacesAndNewlines),
            "body": text.trimmingCharacters(in: .whitespacesAndNewlines)
        ])
        return try await request(
            path: "families/\(releasePath(familyPublicId))/wird/today",
            method: "PATCH",
            body: payload,
            authenticated: true
        )
    }

    func completeFamilyWird(familyPublicId: String, wirdPublicId: String) async throws -> FamilyWirdCompletion {
        try await request(
            path: "families/\(releasePath(familyPublicId))/wird/\(releasePath(wirdPublicId))/complete",
            method: "POST",
            body: nil,
            authenticated: true
        )
    }

    func updateFamilyReminder(familyPublicId: String, enabled: Bool, time: String?) async throws -> FamilyReminderResult {
        var payload: [String: Any] = ["enabled": enabled]
        if enabled, let time {
            payload["time"] = time
        } else {
            payload["time"] = NSNull()
        }
        return try await request(
            path: "families/\(releasePath(familyPublicId))/reminder",
            method: "PATCH",
            body: try JSONSerialization.data(withJSONObject: payload),
            authenticated: true
        )
    }

    func duaFeed() async throws -> [DuaRequest] {
        try await request(path: "dua-requests/feed", method: "GET", body: nil, authenticated: true)
    }

    func myDuaRequests() async throws -> [DuaRequest] {
        try await request(path: "dua-requests/me", method: "GET", body: nil, authenticated: true)
    }

    func createDuaRequest(
        body text: String,
        category: DuaCategory,
        visibility: DuaVisibility,
        isAnonymous: Bool
    ) async throws -> DuaRequest {
        let payload: [String: Any] = [
            "body": text.trimmingCharacters(in: .whitespacesAndNewlines),
            "category": category.rawValue,
            "visibility": visibility.rawValue,
            "isAnonymous": visibility == .members ? isAnonymous : false
        ]
        return try await request(
            path: "dua-requests",
            method: "POST",
            body: try JSONSerialization.data(withJSONObject: payload),
            authenticated: true
        )
    }

    func prayForDua(publicId: String) async throws -> DuaPrayerResult {
        try await request(
            path: "dua-requests/\(releasePath(publicId))/prayers",
            method: "POST",
            body: nil,
            authenticated: true
        )
    }

    func updateDuaStatus(publicId: String, status: String) async throws -> DuaRequest {
        let body = try encoder.encode(["status": status])
        return try await request(
            path: "dua-requests/\(releasePath(publicId))/status",
            method: "PATCH",
            body: body,
            authenticated: true
        )
    }

    func memorialFeed() async throws -> [MemorialProfile] {
        try await request(path: "memorials/feed", method: "GET", body: nil, authenticated: true)
    }

    func myMemorials() async throws -> [MemorialProfile] {
        try await request(path: "memorials/me", method: "GET", body: nil, authenticated: true)
    }

    func createMemorial(
        fullName: String,
        deathDate: String?,
        relationship: String,
        city: String,
        biography: String,
        photoPublicId: String?
    ) async throws -> MemorialProfile {
        var payload: [String: Any] = [
            "fullName": fullName.trimmingCharacters(in: .whitespacesAndNewlines)
        ]
        if let deathDate, !deathDate.isEmpty { payload["deathDate"] = deathDate }
        for (key, value) in [
            ("relationship", relationship),
            ("city", city),
            ("biography", biography)
        ] {
            let clean = value.trimmingCharacters(in: .whitespacesAndNewlines)
            if !clean.isEmpty { payload[key] = clean }
        }
        if let photoPublicId { payload["photoPublicId"] = photoPublicId }
        return try await request(
            path: "memorials",
            method: "POST",
            body: try JSONSerialization.data(withJSONObject: payload),
            authenticated: true
        )
    }

    func updateMemorial(
        publicId: String,
        fullName: String,
        deathDate: String?,
        relationship: String,
        city: String,
        biography: String,
        photoPublicId: String?
    ) async throws -> MemorialProfile {
        var payload: [String: Any] = [
            "fullName": fullName.trimmingCharacters(in: .whitespacesAndNewlines),
            "relationship": relationship.trimmingCharacters(in: .whitespacesAndNewlines),
            "city": city.trimmingCharacters(in: .whitespacesAndNewlines),
            "biography": biography.trimmingCharacters(in: .whitespacesAndNewlines)
        ]
        if let deathDate, !deathDate.isEmpty { payload["deathDate"] = deathDate }
        if let photoPublicId { payload["photoPublicId"] = photoPublicId }
        return try await request(
            path: "memorials/\(releasePath(publicId))",
            method: "PATCH",
            body: try JSONSerialization.data(withJSONObject: payload),
            authenticated: true
        )
    }

    func deleteMemorial(publicId: String) async throws {
        _ = try await perform(
            path: "memorials/\(releasePath(publicId))",
            method: "DELETE",
            body: nil,
            authenticated: true
        )
    }

    func readMemorialFatiha(publicId: String) async throws -> MemorialFatihaResult {
        try await request(
            path: "memorials/\(releasePath(publicId))/fatiha",
            method: "POST",
            body: nil,
            authenticated: true
        )
    }

    func updateMemorialStatus(publicId: String, status: String) async throws -> MemorialProfile {
        let body = try encoder.encode(["status": status])
        return try await request(
            path: "memorials/\(releasePath(publicId))/status",
            method: "PATCH",
            body: body,
            authenticated: true
        )
    }

    func updateMemorial(
        publicId: String,
        fullName: String,
        deathDate: String?,
        relationship: String,
        city: String,
        biography: String,
        photoPublicId: String?
    ) async throws -> MemorialProfile {
        var payload: [String: Any] = [
            "fullName": fullName.trimmingCharacters(in: .whitespacesAndNewlines),
            "relationship": relationship.trimmingCharacters(in: .whitespacesAndNewlines),
            "city": city.trimmingCharacters(in: .whitespacesAndNewlines),
            "biography": biography.trimmingCharacters(in: .whitespacesAndNewlines)
        ]
        if let deathDate, !deathDate.isEmpty {
            payload["deathDate"] = deathDate
        }
        if let photoPublicId {
            payload["photoPublicId"] = photoPublicId
        }
        return try await request(
            path: "memorials/\(releasePath(publicId))",
            method: "PATCH",
            body: try JSONSerialization.data(withJSONObject: payload),
            authenticated: true
        )
    }

    func deleteMemorial(publicId: String) async throws -> MemorialDeleteResult {
        try await request(
            path: "memorials/\(releasePath(publicId))",
            method: "DELETE",
            body: nil,
            authenticated: true
        )
    }

    func memorialPhotoData(photoPublicId: String) async throws -> Data {
        try await perform(
            path: "memorials/photos/\(releasePath(photoPublicId))",
            method: "GET",
            body: nil,
            authenticated: true,
            accept: "image/*"
        )
    }

    func uploadMemorialPhoto(jpegData: Data) async throws -> MediaUploadRecord {
        guard !jpegData.isEmpty, jpegData.count <= 5 * 1024 * 1024 else {
            throw APIClientError.backend("صورة الذكرى يجب ألا تتجاوز 5MB")
        }

        let boundary = "AlSaadMemorial\(UUID().uuidString.replacingOccurrences(of: "-", with: ""))"
        var body = Data()
        body.appendReleaseString("--\(boundary)\r\n")
        body.appendReleaseString("Content-Disposition: form-data; name=\"file\"; filename=\"memorial.jpg\"\r\n")
        body.appendReleaseString("Content-Type: image/jpeg\r\n\r\n")
        body.append(jpegData)
        body.appendReleaseString("\r\n--\(boundary)\r\n")
        body.appendReleaseString("Content-Disposition: form-data; name=\"visibility\"\r\n\r\n")
        body.appendReleaseString("PROTECTED\r\n--\(boundary)--\r\n")

        let data = try await perform(
            path: "media",
            method: "POST",
            body: body,
            authenticated: true,
            contentType: "multipart/form-data; boundary=\(boundary)"
        )
        do {
            return try JSONDecoder().decode(APIEnvelope<MediaUploadRecord>.self, from: data).data
        } catch {
            throw APIClientError.invalidResponse
        }
    }

    private func releasePath(_ value: String) -> String {
        var allowed = CharacterSet.alphanumerics
        allowed.insert(charactersIn: "-_")
        return value.addingPercentEncoding(withAllowedCharacters: allowed) ?? value
    }
}

private extension Data {
    mutating func appendReleaseString(_ value: String) {
        if let data = value.data(using: .utf8) {
            append(data)
        }
    }
}
