import Foundation

enum AppConfig {
    static var apiBaseURL: URL {
        guard
            let value = Bundle.main.object(forInfoDictionaryKey: "ALSaadAPIBaseURL") as? String,
            let url = URL(string: value)
        else {
            preconditionFailure("ALSaadAPIBaseURL is missing or invalid")
        }
        return url
    }

    static let applicationVersion = "ios-0.1.0"
}
