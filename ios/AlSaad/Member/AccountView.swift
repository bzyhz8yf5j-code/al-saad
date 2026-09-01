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
                    VStack(spacing: 12) {
                        ProfileAvatarEditor()

                        VStack(spacing: 4) {
                            Text(displayName).font(.headline)
                            if let email = session.member?.email {
                                Text(email)
                                    .font(.subheadline)
                                    .foregroundStyle(.secondary)
                                    .environment(\.layoutDirection, .leftToRight)
                            }
                        }
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 8)
                }

                Section("رحلة الأثر") {
                    NavigationLink {
                        SaadImpactView()
                    } label: {
                        Label("بطاقة السعد • الشجرة • الإنجازات", systemImage: "leaf.fill")
                    }
                }

                Section("الحساب") {
                    NavigationLink {
                        AccountSettingsView()
                    } label: {
                        Label("الملف والخصوصية والإشعارات", systemImage: "slider.horizontal.3")
                    }

                    NavigationLink {
                        NotificationCenterView()
                    } label: {
                        Label("مركز إشعارات السعد", systemImage: "bell.fill")
                    }

                    NavigationLink {
                        ModerationHistoryView()
                    } label: {
                        Label("البلاغات والاعتراضات", systemImage: "checkmark.shield.fill")
                    }

                    NavigationLink {
                        BlockedMembersView()
                    } label: {
                        Label("الحسابات المحظورة", systemImage: "person.crop.circle.badge.xmark")
                    }
                }

                Section("الأمان") {
                    NavigationLink {
                        SecurityCenterView()
                    } label: {
                        Label("درع السعد — الأجهزة والجلسات", systemImage: "lock.shield.fill")
                    }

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
            .refreshable { await session.refreshMember() }
        }
    }
}
