import Foundation

@MainActor
protocol SessionExpirationHandling: AnyObject {
    func sessionDidExpire()
}

@MainActor
final class SessionExpirationCenter {
    static let shared = SessionExpirationCenter()

    private weak var handler: SessionExpirationHandling?

    private init() {}

    func register(_ handler: SessionExpirationHandling) {
        self.handler = handler
    }

    func expire() {
        handler?.sessionDidExpire()
    }
}
