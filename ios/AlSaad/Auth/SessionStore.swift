import Combine
import Foundation
import UIKit

@MainActor
final class SessionStore: ObservableObject, SessionExpirationHandling {
    enum State: Equatable {
        case loading
        case signedOut
        case twoFactor(challengeToken: String)
        case signedIn
    }

    @Published private(set) var state: State = .loading
    @Published private(set) var member: PublicMember?
    @Published var message = ""
    @Published var busy = false
    @Published var showNoorOnboarding = false

    private let api: APIClient
    private var onboardingAfterAuthentication = false

    init(api: APIClient = .shared) {
        self.api = api
        SessionExpirationCenter.shared.register(self)
    }

    func restore() async {
        guard state == .loading else { return }
        do {
            member = try await api.restoreSession()
            state = .signedIn
            await registerDeviceSilently()
        } catch {
            state = .signedOut
            member = nil
        }
    }

    func login(identifier: String, password: String) async {
        guard !busy else { return }
        onboardingAfterAuthentication = false
        showNoorOnboarding = false
        busy = true
        message = ""
        defer { busy = false }
        do {
            let outcome = try await api.login(
                email: identifier.trimmingCharacters(in: .whitespacesAndNewlines),
                password: password
            )
            try await accept(outcome)
        } catch {
            message = error.localizedDescription
        }
    }

    func register(_ registration: AccountRegistrationRequest) async {
        guard !busy else { return }
        onboardingAfterAuthentication = true
        showNoorOnboarding = false
        busy = true
        message = ""
        defer { busy = false }
        do {
            let outcome = try await api.registerAccount(registration)
            try await accept(outcome)
        } catch {
            onboardingAfterAuthentication = false
            message = error.localizedDescription
        }
    }

    func verifyTwoFactor(code: String) async {
        guard case .twoFactor(let challengeToken) = state, !busy else { return }
        busy = true
        message = ""
        defer { busy = false }
        do {
            let outcome = try await api.completeTwoFactor(
                challengeToken: challengeToken,
                code: code.trimmingCharacters(in: .whitespacesAndNewlines)
            )
            try await accept(outcome)
        } catch {
            message = error.localizedDescription
        }
    }

    func cancelTwoFactor() {
        onboardingAfterAuthentication = false
        showNoorOnboarding = false
        state = .signedOut
        message = ""
    }

    func refreshMember() async {
        guard state == .signedIn else { return }
        do {
            member = try await api.currentMember()
        } catch {
            message = error.localizedDescription
        }
    }

    func applyMember(_ updated: PublicMember) {
        member = updated
    }

    func logout() async {
        busy = true
        await api.logout()
        member = nil
        onboardingAfterAuthentication = false
        showNoorOnboarding = false
        state = .signedOut
        busy = false
    }

    func sessionDidExpire() {
        member = nil
        onboardingAfterAuthentication = false
        showNoorOnboarding = false
        state = .signedOut
        busy = false
        message = APIClientError.unauthenticated.errorDescription ?? "انتهت جلسة الدخول"
    }

    private func accept(_ outcome: AuthenticationOutcome) async throws {
        switch outcome {
        case .twoFactor(let challengeToken):
            state = .twoFactor(challengeToken: challengeToken)
        case .authenticated:
            member = try await api.currentMember()
            state = .signedIn
            if onboardingAfterAuthentication {
                showNoorOnboarding = true
                onboardingAfterAuthentication = false
            }
            await registerDeviceSilently()
        }
    }

    private func registerDeviceSilently() async {
        let device = UIDevice.current
        try? await api.registerCurrentDevice(
            name: "تطبيق السعد على iPhone",
            model: device.model,
            operatingSystem: device.systemName,
            osVersion: device.systemVersion
        )
    }
}
