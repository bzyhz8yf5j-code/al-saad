import SwiftUI

enum AlSaadFontSize: String, CaseIterable, Identifiable {
    case small
    case standard
    case large

    var id: String { rawValue }

    var title: String {
        switch self {
        case .small: "صغير"
        case .standard: "متوسط"
        case .large: "كبير"
        }
    }

    var dynamicTypeSize: DynamicTypeSize {
        switch self {
        case .small: .medium
        case .standard: .large
        case .large: .xLarge
        }
    }
}

private struct AlSaadReduceMotionPreference: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var systemReduceMotion
    let enabled: Bool

    func body(content: Content) -> some View {
        content.environment(\.accessibilityReduceMotion, systemReduceMotion || enabled)
    }
}

@main
@MainActor
struct AlSaadApp: App {
    @Environment(\.scenePhase) private var scenePhase
    @StateObject private var session = SessionStore()
    @StateObject private var prayer = PrayerStore()
    @StateObject private var connectivity = ConnectivityStore()
    @AppStorage("alSaadAppearanceMode") private var appearanceModeRaw = AlSaadAppearanceMode.system.rawValue
    @AppStorage("alSaadFontSize") private var fontSizeRaw = AlSaadFontSize.standard.rawValue
    @AppStorage("alSaadReduceMotion") private var reduceMotion = false

    private var preferredScheme: ColorScheme? {
        AlSaadAppearanceMode(rawValue: appearanceModeRaw)?.colorScheme
    }

    private var fontSize: AlSaadFontSize {
        AlSaadFontSize(rawValue: fontSizeRaw) ?? .standard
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
                .dynamicTypeSize(fontSize.dynamicTypeSize)
                .modifier(AlSaadReduceMotionPreference(enabled: reduceMotion))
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
