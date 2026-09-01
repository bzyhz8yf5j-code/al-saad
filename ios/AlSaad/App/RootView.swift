import SwiftUI

struct RootView: View {
    @EnvironmentObject private var session: SessionStore
    @EnvironmentObject private var connectivity: ConnectivityStore

    var body: some View {
        ZStack(alignment: .top) {
            AlSaadScreenBackground()

            Group {
                switch session.state {
                case .loading:
                    AlSaadLoadingView()
                case .signedOut:
                    LoginView()
                case .twoFactor:
                    TwoFactorView()
                case .signedIn:
                    MemberTabView()
                }
            }

            ConnectivityBanner()
                .animation(.easeInOut(duration: 0.2), value: connectivity.isConnected)
                .animation(.easeInOut(duration: 0.2), value: connectivity.isConstrained)
                .animation(.easeInOut(duration: 0.2), value: connectivity.isExpensive)
        }
    }
}

private struct AlSaadLoadingView: View {
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        VStack(spacing: 17) {
            AlSaadApprovedLogo(width: 145)

            VStack(spacing: 6) {
                Text("وقف رقمي وأثرٌ باقٍ")
                    .font(.headline.weight(.bold))
                    .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                Text("نهيئ مساحتك بهدوء")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }

            ProgressView()
                .tint(AlSaadBrand.gold)
                .controlSize(.large)
                .padding(.top, 2)
        }
        .padding(.horizontal, 32)
        .padding(.vertical, 30)
        .frame(maxWidth: 330)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 28, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 28, style: .continuous)
                .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.28 : 0.2), lineWidth: 1)
        }
        .shadow(color: Color.black.opacity(colorScheme == .dark ? 0.24 : 0.08), radius: 24, y: 12)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

private struct MemberTabView: View {
    var body: some View {
        TabView {
            NoorView()
                .tabItem { Label("قاعة النور", systemImage: "sparkles") }

            MihrabView()
                .tabItem { Label("محراب السعد", systemImage: "moon.stars") }

            CommunityHubView()
                .tabItem { Label("المجتمع", systemImage: "person.3.fill") }

            MessagesInboxView()
                .tabItem { Label("الرسائل", systemImage: "message.fill") }

            AccountView()
                .tabItem { Label("الحساب", systemImage: "person.crop.circle") }
        }
        .tint(AlSaadBrand.gold)
        .toolbarBackground(AlSaadBrand.emeraldDeep.opacity(0.98), for: .tabBar)
        .toolbarBackground(.visible, for: .tabBar)
        .toolbarColorScheme(.dark, for: .tabBar)
    }
}
