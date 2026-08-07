import SwiftUI

@MainActor
struct SecurityCenterView: View {
    @StateObject private var store = SecurityStore()

    var body: some View {
        List {
            if let overview = store.overview {
                Section("الحماية") {
                    statusRow("التحقق بخطوتين", value: overview.twoFactorEnabled ? "مفعّل" : "غير مفعّل")
                    statusRow("الجلسات النشطة", value: String(overview.activeSessions))
                    statusRow("الأجهزة النشطة", value: String(overview.activeDevices))
                    statusRow("الأجهزة الموثوقة", value: String(overview.trustedDevices))
                }
            }

            Section {
                Button(role: .destructive) {
                    Task { await store.revokeOtherSessions() }
                } label: {
                    Label(
                        store.workingId == "others" ? "جارٍ الإلغاء…" : "إلغاء جميع الجلسات الأخرى",
                        systemImage: "rectangle.stack.badge.minus"
                    )
                }
                .disabled(store.workingId != nil)
            } footer: {
                Text("تبقى جلسة هذا iPhone الحالية فعالة.")
            }

            Section("الجلسات") {
                if store.sessions.isEmpty, !store.loading {
                    Text("لا توجد جلسات مسجلة.")
                        .foregroundStyle(.secondary)
                }

                ForEach(store.sessions) { session in
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Text(session.device?.deviceName ?? "جلسة دخول")
                                .font(.headline)
                            Spacer()
                            if session.isCurrent {
                                Text("الحالية")
                                    .font(.caption.bold())
                                    .foregroundStyle(.green)
                            }
                        }
                        Text("آخر نشاط: \(formatted(session.lastActivityAt))")
                            .font(.caption)
                            .foregroundStyle(.secondary)

                        if !session.isCurrent, session.status == "ACTIVE" {
                            Button("إلغاء هذه الجلسة", role: .destructive) {
                                Task { await store.revoke(session: session) }
                            }
                            .disabled(store.workingId != nil)
                        }
                    }
                    .padding(.vertical, 4)
                }
            }

            Section("الأجهزة") {
                if store.devices.isEmpty, !store.loading {
                    Text("لا توجد أجهزة مسجلة.")
                        .foregroundStyle(.secondary)
                }

                ForEach(store.devices) { device in
                    VStack(alignment: .leading, spacing: 9) {
                        HStack {
                            Image(systemName: device.platform == "IOS" ? "iphone" : "desktopcomputer")
                            Text(device.deviceName ?? device.operatingSystem ?? "جهاز")
                                .font(.headline)
                            Spacer()
                            if device.isCurrent {
                                Text("هذا الجهاز")
                                    .font(.caption.bold())
                                    .foregroundStyle(.green)
                            }
                        }

                        Text("آخر ظهور: \(formatted(device.lastSeenAt))")
                            .font(.caption)
                            .foregroundStyle(.secondary)

                        if device.isActive {
                            HStack {
                                Button(device.isTrusted ? "إلغاء الثقة" : "اعتبار الجهاز موثوقاً") {
                                    Task { await store.setTrusted(device: device, value: !device.isTrusted) }
                                }
                                .buttonStyle(.bordered)
                                .disabled(store.workingId != nil)

                                if !device.isCurrent {
                                    Button("إلغاء الجهاز", role: .destructive) {
                                        Task { await store.revoke(device: device) }
                                    }
                                    .buttonStyle(.bordered)
                                    .disabled(store.workingId != nil)
                                }
                            }
                        } else {
                            Text("ملغى")
                                .font(.caption.bold())
                                .foregroundStyle(.secondary)
                        }
                    }
                    .padding(.vertical, 5)
                }
            }

            if !store.message.isEmpty {
                Section {
                    Text(store.message)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
        }
        .navigationTitle("درع السعد")
        .navigationBarTitleDisplayMode(.inline)
        .overlay {
            if store.loading && store.overview == nil {
                ProgressView("جارٍ تحميل الأمان…")
            }
        }
        .task { await store.load() }
        .refreshable { await store.load() }
    }

    private func statusRow(_ title: String, value: String) -> some View {
        HStack {
            Text(title)
            Spacer()
            Text(value)
                .foregroundStyle(.secondary)
        }
    }

    private func formatted(_ value: String?) -> String {
        guard let value, let date = parseAlSaadISO8601(value) else { return "—" }
        return date.formatted(date: .abbreviated, time: .shortened)
    }
}
