import Combine
import CoreLocation
import Foundation

struct QiblaDirection {
    static let kaabaLatitude = 21.4225
    static let kaabaLongitude = 39.8262

    static func bearing(latitude: Double, longitude: Double) -> Double {
        let lat1 = latitude * .pi / 180
        let lat2 = kaabaLatitude * .pi / 180
        let deltaLongitude = (kaabaLongitude - longitude) * .pi / 180

        let y = sin(deltaLongitude) * cos(lat2)
        let x = cos(lat1) * sin(lat2) - sin(lat1) * cos(lat2) * cos(deltaLongitude)
        return normalized(atan2(y, x) * 180 / .pi)
    }

    static func relativeDirection(qiblaBearing: Double, deviceHeading: Double) -> Double {
        normalized(qiblaBearing - deviceHeading)
    }

    static func normalized(_ degrees: Double) -> Double {
        let value = degrees.truncatingRemainder(dividingBy: 360)
        return value >= 0 ? value : value + 360
    }

    static func shortestOffset(_ degrees: Double) -> Double {
        let value = normalized(degrees)
        return value > 180 ? value - 360 : value
    }
}

@MainActor
final class QiblaCompassStore: NSObject, ObservableObject, CLLocationManagerDelegate {
    @Published private(set) var authorizationStatus: CLAuthorizationStatus
    @Published private(set) var qiblaBearing: Double?
    @Published private(set) var deviceHeading: Double?
    @Published private(set) var relativeDirection: Double?
    @Published private(set) var headingAccuracy: Double?
    @Published private(set) var locating = false
    @Published var message = ""

    private let manager = CLLocationManager()

    override init() {
        authorizationStatus = manager.authorizationStatus
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBest
        manager.headingFilter = 1
        manager.headingOrientation = .portrait
    }

    func start() {
        message = ""
        authorizationStatus = manager.authorizationStatus

        switch authorizationStatus {
        case .notDetermined:
            manager.requestWhenInUseAuthorization()
        case .authorizedAlways, .authorizedWhenInUse:
            beginUpdates()
        case .denied, .restricted:
            message = "اتجاه القبلة يحتاج إذن الموقع. يمكنك تفعيله من إعدادات iPhone."
        @unknown default:
            message = "تعذر تحديد حالة إذن الموقع."
        }
    }

    func refresh() {
        guard authorizationStatus == .authorizedAlways || authorizationStatus == .authorizedWhenInUse else {
            start()
            return
        }
        locating = true
        manager.requestLocation()
        if CLLocationManager.headingAvailable() {
            manager.startUpdatingHeading()
        }
    }

    func stop() {
        manager.stopUpdatingHeading()
        manager.stopUpdatingLocation()
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        authorizationStatus = manager.authorizationStatus
        if authorizationStatus == .authorizedAlways || authorizationStatus == .authorizedWhenInUse {
            beginUpdates()
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        locating = false
        guard let location = locations.last, location.horizontalAccuracy >= 0 else {
            message = "لم يصل موقع صالح من الجهاز."
            return
        }
        qiblaBearing = QiblaDirection.bearing(
            latitude: location.coordinate.latitude,
            longitude: location.coordinate.longitude
        )
        updateRelativeDirection()
        if CLLocationManager.headingAvailable() {
            message = "حرّك الهاتف بهدوء حتى تستقر البوصلة، ثم اجعل السهم للأعلى."
        } else {
            message = "تم حساب زاوية القبلة، لكن هذا الجهاز لا يوفّر بوصلة اتجاه."
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
        guard newHeading.headingAccuracy >= 0 else { return }
        let heading = newHeading.trueHeading >= 0 ? newHeading.trueHeading : newHeading.magneticHeading
        deviceHeading = QiblaDirection.normalized(heading)
        headingAccuracy = newHeading.headingAccuracy
        updateRelativeDirection()
    }

    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        locating = false
        message = "تعذر تحديث الموقع الآن. حاول مرة أخرى في مكان مفتوح."
    }

    func locationManagerShouldDisplayHeadingCalibration(_ manager: CLLocationManager) -> Bool {
        (headingAccuracy ?? 0) > 20
    }

    private func beginUpdates() {
        locating = true
        manager.requestLocation()
        if CLLocationManager.headingAvailable() {
            manager.startUpdatingHeading()
        }
    }

    private func updateRelativeDirection() {
        guard let qiblaBearing, let deviceHeading else { return }
        relativeDirection = QiblaDirection.relativeDirection(
            qiblaBearing: qiblaBearing,
            deviceHeading: deviceHeading
        )
    }
}
