import Combine
import CoreLocation
import Foundation

@MainActor
final class NearbyLocationStore: NSObject, ObservableObject, CLLocationManagerDelegate {
    @Published private(set) var authorizationStatus: CLAuthorizationStatus
    @Published private(set) var coordinate: NearbyCoordinate?
    @Published private(set) var locating = false
    @Published var message = ""

    private let manager = CLLocationManager()
    private var requestedByUser = false

    override init() {
        authorizationStatus = manager.authorizationStatus
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
    }

    func requestCurrentLocation() {
        requestedByUser = true
        message = ""
        authorizationStatus = manager.authorizationStatus

        switch authorizationStatus {
        case .notDetermined:
            manager.requestWhenInUseAuthorization()
        case .authorizedAlways, .authorizedWhenInUse:
            locating = true
            manager.requestLocation()
        case .denied, .restricted:
            locating = false
            message = "إذن الموقع غير متاح. يمكنك إدخال الإحداثيات يدوياً أو تغيير الإذن من إعدادات iPhone."
        @unknown default:
            locating = false
            message = "تعذر تحديد حالة إذن الموقع."
        }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        authorizationStatus = manager.authorizationStatus
        guard requestedByUser else { return }

        if authorizationStatus == .authorizedAlways || authorizationStatus == .authorizedWhenInUse {
            locating = true
            manager.requestLocation()
        } else if authorizationStatus == .denied || authorizationStatus == .restricted {
            locating = false
            message = "إذن الموقع غير متاح. لن يُرسل موقع جهازك ما لم تطلب البحث بالقرب منك."
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        locating = false
        guard let location = locations.last else {
            message = "لم يصل موقع صالح من الجهاز."
            return
        }

        coordinate = NearbyCoordinate(
            latitude: rounded(location.coordinate.latitude),
            longitude: rounded(location.coordinate.longitude)
        )
        message = "تم استلام موقعك لهذا الطلب فقط. السعد لا يحفظ موقع جهازك كسجل شخصي."
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        locating = false
        message = "تعذر الحصول على الموقع حالياً. يمكنك الاستمرار بالإحداثيات اليدوية."
    }

    private func rounded(_ value: Double) -> Double {
        (value * 100_000).rounded() / 100_000
    }
}
