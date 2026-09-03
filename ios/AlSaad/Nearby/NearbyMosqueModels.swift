import Foundation

struct NearbyCoordinate: Equatable, Sendable {
    let latitude: Double
    let longitude: Double
}

struct NearbyMosque: Decodable, Identifiable, Sendable {
    let publicId: String
    let source: String?
    let sourceRef: String?
    let sourceLabel: String?
    let managedBySaad: Bool?
    let name: String
    let address: String?
    let city: String?
    let countryCode: String
    let latitude: Double
    let longitude: Double
    let notes: String?
    let ownedByViewer: Bool
    let confirmedByViewer: Bool
    let confirmationCount: Int
    let communityVerified: Bool
    let createdAt: String?
    let updatedAt: String?
    let distanceKm: Double?

    var id: String { publicId }

    var isDirectory: Bool { source == "OPENSTREETMAP" }

    init(
        publicId: String,
        source: String? = nil,
        sourceRef: String? = nil,
        sourceLabel: String? = nil,
        managedBySaad: Bool? = nil,
        name: String,
        address: String?,
        city: String?,
        countryCode: String,
        latitude: Double,
        longitude: Double,
        notes: String?,
        ownedByViewer: Bool,
        confirmedByViewer: Bool,
        confirmationCount: Int,
        communityVerified: Bool,
        createdAt: String?,
        updatedAt: String?,
        distanceKm: Double?
    ) {
        self.publicId = publicId
        self.source = source
        self.sourceRef = sourceRef
        self.sourceLabel = sourceLabel
        self.managedBySaad = managedBySaad
        self.name = name
        self.address = address
        self.city = city
        self.countryCode = countryCode
        self.latitude = latitude
        self.longitude = longitude
        self.notes = notes
        self.ownedByViewer = ownedByViewer
        self.confirmedByViewer = confirmedByViewer
        self.confirmationCount = confirmationCount
        self.communityVerified = communityVerified
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.distanceKm = distanceKm
    }

    var coordinate: NearbyCoordinate {
        NearbyCoordinate(latitude: latitude, longitude: longitude)
    }

    var locationLabel: String {
        let values = [city, address]
            .compactMap { value -> String? in
                guard let trimmed = value?.trimmingCharacters(in: .whitespacesAndNewlines), !trimmed.isEmpty else {
                    return nil
                }
                return trimmed
            }
        return values.isEmpty ? countryCode : values.joined(separator: " • ")
    }

    var distanceLabel: String? {
        guard let distanceKm else { return nil }
        return "\(distanceKm.formatted(.number.precision(.fractionLength(1)))) كم"
    }

    func applying(_ confirmation: NearbyMosqueConfirmation) -> NearbyMosque {
        NearbyMosque(
            publicId: publicId,
            source: source,
            sourceRef: sourceRef,
            sourceLabel: sourceLabel,
            managedBySaad: managedBySaad,
            name: name,
            address: address,
            city: city,
            countryCode: countryCode,
            latitude: latitude,
            longitude: longitude,
            notes: notes,
            ownedByViewer: ownedByViewer,
            confirmedByViewer: confirmation.confirmed,
            confirmationCount: confirmation.confirmationCount,
            communityVerified: confirmation.communityVerified,
            createdAt: createdAt,
            updatedAt: updatedAt,
            distanceKm: distanceKm
        )
    }
}

struct NearbyMosqueDirectoryResponse: Decodable, Sendable {
    let items: [NearbyMosque]
    let unavailable: Bool
    let source: String
    let fetchedAt: String
}

struct NearbyMosqueConfirmation: Decodable, Sendable {
    let confirmed: Bool
    let duplicate: Bool
    let confirmationCount: Int
    let communityVerified: Bool
}

struct CreateNearbyMosqueRequest: Encodable, Sendable, Equatable {
    let name: String
    let address: String?
    let city: String?
    let countryCode: String
    let latitude: Double
    let longitude: Double
    let notes: String?
}

enum NearbyMosqueValidationError: LocalizedError, Equatable {
    case nameRequired
    case nameTooLong
    case addressTooLong
    case cityTooLong
    case invalidCountryCode
    case invalidLatitude
    case invalidLongitude
    case notesTooLong

    var errorDescription: String? {
        switch self {
        case .nameRequired:
            "اكتب اسم المسجد بحرفين على الأقل."
        case .nameTooLong:
            "اسم المسجد أطول من الحد المسموح."
        case .addressTooLong:
            "العنوان أطول من الحد المسموح."
        case .cityTooLong:
            "اسم المدينة أطول من الحد المسموح."
        case .invalidCountryCode:
            "رمز الدولة يجب أن يكون حرفين مثل IQ."
        case .invalidLatitude:
            "خط العرض غير صالح."
        case .invalidLongitude:
            "خط الطول غير صالح."
        case .notesTooLong:
            "الملاحظات أطول من الحد المسموح."
        }
    }
}

struct NearbyMosqueDraft: Equatable, Sendable {
    var name = ""
    var address = ""
    var city = ""
    var countryCode = "IQ"
    var latitude = ""
    var longitude = ""
    var notes = ""

    func validatedRequest() throws -> CreateNearbyMosqueRequest {
        let normalizedName = normalizedSingleLine(name)
        guard normalizedName.count >= 2 else { throw NearbyMosqueValidationError.nameRequired }
        guard normalizedName.count <= 180 else { throw NearbyMosqueValidationError.nameTooLong }

        let normalizedAddress = normalizedOptionalSingleLine(address)
        guard (normalizedAddress?.count ?? 0) <= 255 else { throw NearbyMosqueValidationError.addressTooLong }

        let normalizedCity = normalizedOptionalSingleLine(city)
        guard (normalizedCity?.count ?? 0) <= 100 else { throw NearbyMosqueValidationError.cityTooLong }

        let normalizedCountryCode = countryCode
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .uppercased()
        guard
            normalizedCountryCode.range(
                of: #"^[A-Z]{2}$"#,
                options: .regularExpression
            ) != nil
        else {
            throw NearbyMosqueValidationError.invalidCountryCode
        }

        guard let latitudeValue = coordinateValue(latitude), (-90...90).contains(latitudeValue) else {
            throw NearbyMosqueValidationError.invalidLatitude
        }
        guard let longitudeValue = coordinateValue(longitude), (-180...180).contains(longitudeValue) else {
            throw NearbyMosqueValidationError.invalidLongitude
        }

        let normalizedNotes = notes.trimmingCharacters(in: .whitespacesAndNewlines)
        guard normalizedNotes.count <= 500 else { throw NearbyMosqueValidationError.notesTooLong }

        return CreateNearbyMosqueRequest(
            name: normalizedName,
            address: normalizedAddress,
            city: normalizedCity,
            countryCode: normalizedCountryCode,
            latitude: latitudeValue,
            longitude: longitudeValue,
            notes: normalizedNotes.isEmpty ? nil : normalizedNotes
        )
    }

    mutating func apply(_ coordinate: NearbyCoordinate) {
        latitude = String(format: "%.5f", coordinate.latitude)
        longitude = String(format: "%.5f", coordinate.longitude)
    }

    private func normalizedSingleLine(_ value: String) -> String {
        value
            .split(whereSeparator: { $0.isWhitespace })
            .joined(separator: " ")
    }

    private func normalizedOptionalSingleLine(_ value: String) -> String? {
        let normalized = normalizedSingleLine(value)
        return normalized.isEmpty ? nil : normalized
    }

    private func coordinateValue(_ value: String) -> Double? {
        let normalized = value
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .replacingOccurrences(of: "٫", with: ".")
            .replacingOccurrences(of: ",", with: ".")
        return Double(normalized)
    }
}
