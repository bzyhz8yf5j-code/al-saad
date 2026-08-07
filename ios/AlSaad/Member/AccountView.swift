import SwiftUI

struct AccountView: View {
    @EnvironmentObject private var session: SessionStore

    private var displayName: String {
        session.member?.profile?.displayName
            ?? session.member?.profile?.fullName
            ?? "عضو السعد"
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    HStack(spacing: 14) {
                        Image(systemName: "person.crop.circle.fill")
                            .font(.system(size: 52))
                            .foregroundStyle(.tint)
                        VStack(alignment: .leading, spacing: 4) {
                            Text(displayName).font(.headline)
                            if let email = session.member?.email {
                                Text(email)
                                    .font(.subheadline)
                                    .foregroundStyle(.secondary)
                                    .environment(\.layoutDirection, .leftToRight)
                            }
                        }
                    }
                    .padding(.vertical, 8)
                }

                Section("الأمان") {
                    Label("الجلسة محفوظة في Keychain", systemImage: "key.fill")
                    Label("الجهاز مرتبط بمعرّف عشوائي", systemImage: "iphone.gen3")
                    Label("تجديد الدخول يتم تلقائياً", systemImage: "arrow.triangle.2.circlepath")
                }

                Section {
                    Button(role: .destructive) {
                        Task { await session.logout() }
                    } label: {
                        HStack {
                            if session.busy { ProgressView() }
                            Text("تسجيل الخروج")
                        }
                    }
                    .disabled(session.busy)
                }
            }
            .navigationTitle("الحساب")
        }
    }
}
