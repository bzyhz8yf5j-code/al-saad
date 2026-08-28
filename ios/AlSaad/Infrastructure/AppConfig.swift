import Foundation

enum AppConfig {
    static var apiBaseURL: URL {
        guard
            let value = Bundle.main.object(forInfoDictionaryKey: "ALSaadAPIBaseURL") as? String,
            let url = validatedAPIURL(value)
        else {
            preconditionFailure("ALSaadAPIBaseURL is missing, unsafe, or invalid")
        }
        return url
    }

    static var applicationVersion: String {
        let version =
            Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String
            ?? "0.5.0"
        return "ios-\(version)"
    }

    private static func validatedAPIURL(_ value: String) -> URL? {
        guard
            !value.isEmpty,
            value != "AL_SAAD_RELEASE_API_REQUIRED",
            var components = URLComponents(string: value),
            components.user == nil,
            components.password == nil,
            components.query == nil,
            components.fragment == nil,
            components.path == "/api/v1",
            let scheme = components.scheme?.lowercased(),
            let host = components.host?.lowercased()
        else {
            return nil
        }

        components.scheme = scheme
        components.host = host

        if scheme == "https" {
            return components.url
        }

        let loopbackHosts = Set(["localhost", "127.0.0.1", "::1"])
        if scheme == "http", loopbackHosts.contains(host) {
            return components.url
        }

        return nil
    }
}
