import Combine
import Foundation
import Network

@MainActor
final class ConnectivityStore: ObservableObject {
    @Published private(set) var isConnected = true
    @Published private(set) var isExpensive = false
    @Published private(set) var isConstrained = false

    private let monitor = NWPathMonitor()
    private let queue = DispatchQueue(label: "org.alsaad.connectivity", qos: .utility)
    private var started = false

    func start() {
        guard !started else { return }
        started = true

        monitor.pathUpdateHandler = { [weak self] path in
            let connected = path.status == .satisfied
            let expensive = path.isExpensive
            let constrained = path.isConstrained

            Task { @MainActor [weak self] in
                self?.isConnected = connected
                self?.isExpensive = expensive
                self?.isConstrained = constrained
            }
        }

        monitor.start(queue: queue)
    }

    var connectionHint: String {
        if !isConnected {
            return "لا يوجد اتصال بالإنترنت. سيعود السعد للخدمات المتصلة تلقائياً عند رجوع الشبكة."
        }
        if isConstrained {
            return "الاتصال في وضع بيانات منخفضة. يحافظ السعد على تجربة أخف قدر الإمكان."
        }
        if isExpensive {
            return "أنت على شبكة قد تكون محدودة البيانات. تجنب رفع الوسائط الكبيرة إذا لم تكن ضرورية."
        }
        return ""
    }

    deinit {
        monitor.cancel()
    }
}
