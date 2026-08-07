import SwiftUI

@main
@MainActor
struct AlSaadApp: App {
    @StateObject private var session = SessionStore()
    @StateObject private var prayer = PrayerStore()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(session)
                .environmentObject(prayer)
                .environment(\.layoutDirection, .rightToLeft)
                .tint(Color(red: 0.72, green: 0.54, blue: 0.26))
                .task {
                    await session.restore()
                }
        }
    }
}
