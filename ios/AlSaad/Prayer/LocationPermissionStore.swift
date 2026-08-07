import Combine
import CoreLocation
import Foundation

@MainActor
final class LocationPermissionStore: NSObject, ObservableObject, CLLocationManagerDelegate {
    @Published private(set) var authorizationStatus: CLAuthorizationStatus
    @Published private(set) var coordinate: CLLocationCoordinate2D?
    @Published private(set) var locating = false
    @Published var message = ""

    private let manager = CLLocationManager()

    override init() {
        authorizationStatus = manager.authorizationStatus
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyHundredMeters
    }

    func requestCurrentLocation() {
        message = ""
        authorizationStatus = manager.authorizationStatus

        switch authorizationStatus {
        case .notDetermined:
            manager.requestWhenInUseAuthorization()
        case .authorizedAlways, .authorizedWhenInUse:
            locating = true
            manager.requestLocation()
        case .denied, .restricted:
            message = "إذن الموقع غير متاح. يمكنك استخدام المدينة اليدوية أو تغيير الإذن من إعدادات iPhone."
        @unknown default:
            message = "تعذر تحديد حالة إذن الموقع."
        }
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        authorizationStatus = manager.authorizationStatus
        if authorizationStatus == .authorizedAlways || authorizationStatus == .authorizedWhenInUse {
            locating = true
            manager.requestLocation()
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        locating = false
        guard let location = locations.last else {
            message = "لم يصل موقع صالح من الجهاز."
            return
        }
        coordinate = CLLocationCoordinate2D(
            latitude: rounded(location.coordinate.latitude),
            longitude: rounded(location.coordinate.longitude)
        )
        message = "تم استلام الموقع بموافقتك. سيُستخدم لحساب المواقيت عند الحفظ."
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        locating = false
        message = "تعذر الحصول على الموقع حالياً. يمكنك الاستمرار بالمدينة اليدوية."
    }

    private func rounded(_ value: Double) -> Double {
        (value * 100_000).rounded() / 100_000
    }
}
