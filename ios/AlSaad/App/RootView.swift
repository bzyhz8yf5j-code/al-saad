import SwiftUI

struct RootView: View {
    @EnvironmentObject private var session: SessionStore

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            Group {
                switch session.state {
                case .loading:
                    VStack(spacing: 18) {
                        AlSaadApprovedLogo(width: 138)
                        ProgressView()
                            .tint(AlSaadBrand.gold)
                        Text("جارٍ تهيئة السعد…")
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(AlSaadBrand.emeraldDeep.opacity(0.76))
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                case .signedOut:
                    LoginView()
                case .twoFactor:
                    TwoFactorView()
                case .signedIn:
                    MemberTabView()
                }
            }
        }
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
        .toolbarBackground(AlSaadBrand.emeraldDeep, for: .tabBar)
        .toolbarBackground(.visible, for: .tabBar)
        .toolbarColorScheme(.dark, for: .tabBar)
    }
}
