import Foundation

// Production persists secrets in the iOS Keychain. Network tests inject an
// isolated store so simulator signing/entitlements cannot affect auth tests.
protocol AuthenticationTokenStore: Sendable {
    func token(for key: KeychainStore.Key) -> String?
    func setToken(_ value: String, for key: KeychainStore.Key) throws
    func removeToken(for key: KeychainStore.Key)
}

struct KeychainAuthenticationTokenStore: AuthenticationTokenStore {
    func token(for key: KeychainStore.Key) -> String? {
        KeychainStore.string(for: key)
    }

    func setToken(_ value: String, for key: KeychainStore.Key) throws {
        try KeychainStore.set(value, for: key)
    }

    func removeToken(for key: KeychainStore.Key) {
        KeychainStore.remove(key)
    }
}
