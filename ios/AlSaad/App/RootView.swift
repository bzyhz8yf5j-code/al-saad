import SwiftUI

struct RootView: View {
    @EnvironmentObject private var session: SessionStore

    var body: some View {
        Group {
            switch session.state {
            case .loading:
                ProgressView("جارٍ تهيئة السعد…")
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            case .signedOut:
                LoginView()
            case .twoFactor:
                TwoFactorView()
            case .signedIn:
                MemberTabView()
            }
        }
        .background(Color(.systemGroupedBackground))
    }
}

private struct MemberTabView: View {
    var body: some View {
        TabView {
            NoorView()
                .tabItem { Label("قاعة النور", systemImage: "sparkles") }

            MihrabView()
                .tabItem { Label("محراب السعد", systemImage: "moon.stars") }

            MemberDirectoryView()
                .tabItem { Label("الأعضاء", systemImage: "person.2.fill") }

            MessagesInboxView()
                .tabItem { Label("الرسائل", systemImage: "message.fill") }

            AccountView()
                .tabItem { Label("الحساب", systemImage: "person.crop.circle") }
        }
    }
}
