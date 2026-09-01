import SwiftUI

@main
@MainActor
struct AlSaadApp: App {
    @Environment(\.scenePhase) private var scenePhase
    @StateObject private var session = SessionStore()
    @StateObject private var prayer = PrayerStore()
    @StateObject private var connectivity = ConnectivityStore()
    @AppStorage("alSaadAppearanceMode") private var appearanceModeRaw = AlSaadAppearanceMode.system.rawValue

    private var preferredScheme: ColorScheme? {
        AlSaadAppearanceMode(rawValue: appearanceModeRaw)?.colorScheme
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(session)
                .environmentObject(prayer)
                .environmentObject(connectivity)
                .environment(\.layoutDirection, .rightToLeft)
                .tint(AlSaadBrand.emerald)
                .preferredColorScheme(preferredScheme)
                .task {
                    connectivity.start()
                    await session.restore()
                }
                .onChange(of: scenePhase) { _, phase in
                    guard phase == .active, session.state == .signedIn else { return }
                    Task {
                        await session.refreshMember()
                        if prayer.schedule == nil {
                            await prayer.load()
                        } else {
                            await prayer.refresh(announce: false)
                        }
                    }
                }
        }
    }
}
