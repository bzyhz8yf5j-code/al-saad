import SwiftUI

@MainActor
struct MemberProfileView: View {
    let publicId: String

    @State private var profile: MemberPublicProfile?
    @State private var conversation: DirectConversation?
    @State private var reportTarget: ReportTarget?
    @State private var loading = true
    @State private var working = false
    @State private var blocked = false
    @State private var message = ""
    @State private var confirmBlock = false

    var body: some View {
        Group {
            if loading {
                ProgressView("جارٍ تحميل الملف…")
            } else if let profile {
                ScrollView {
                    VStack(spacing: 20) {
                        MemberAvatarView(publicId: profile.publicId, size: 110)

                        VStack(spacing: 5) {
                            Text(profile.displayName)
                                .font(.title2.bold())
                            if let fullName = profile.fullName, fullName != profile.displayName {
                                Text(fullName)
                                    .foregroundStyle(.secondary)
                            }
                            Text(profile.publicId)
                                .font(.caption.monospaced())
                                .foregroundStyle(.secondary)
                                .environment(\.layoutDirection, .leftToRight)
                        }

                        if let biography = profile.biography, !biography.isEmpty {
                            Text(biography)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(16)
                                .background(.background, in: RoundedRectangle(cornerRadius: 18))
                        }

                        VStack(spacing: 10) {
                            detailRow("المدينة", value: profile.city)
                            detailRow("الدولة", value: profile.countryCode)
                            detailRow("الجنس", value: genderLabel(profile.gender))
                            detailRow("تاريخ الميلاد", value: profile.birthDate.map { String($0.prefix(10)) })
                        }
                        .padding(16)
                        .background(.background, in: RoundedRectangle(cornerRadius: 18))

                        if !message.isEmpty {
                            Text(message)
                                .font(.footnote)
                                .foregroundStyle(blocked ? Color.red : Color.secondary)
                                .multilineTextAlignment(.center)
                        }

                        if !blocked {
                            HStack {
                                Button {
                                    Task { await openChat() }
                                } label: {
                                    Label("مراسلة", systemImage: "message.fill")
                                        .frame(maxWidth: .infinity)
                                }
                                .buttonStyle(.borderedProminent)
                                .disabled(working || !profile.canDirectMessage)

                                Menu {
                                    Button(role: .destructive) {
                                        reportTarget = .user(publicId: profile.publicId, name: profile.displayName)
                                    } label: {
                                        Label("إبلاغ", systemImage: "exclamationmark.bubble")
                                    }

                                    Button(role: .destructive) {
                                        confirmBlock = true
                                    } label: {
                                        Label("حظر", systemImage: "person.crop.circle.badge.xmark")
                                    }
                                } label: {
                                    Image(systemName: "ellipsis.circle")
                                        .font(.title3)
                                }
                                .buttonStyle(.bordered)
                                .disabled(working)
                            }
                        }
                    }
                    .padding(20)
                }
            } else {
                ContentUnavailableView(
                    "الملف غير متاح",
                    systemImage: "person.crop.circle.badge.questionmark",
                    description: Text(message.isEmpty ? "قد يكون الملف خاصاً أو غير متاح لك." : message)
                )
            }
        }
        .navigationTitle("ملف العضو")
        .navigationBarTitleDisplayMode(.inline)
        .task { await load() }
        .confirmationDialog(
            "حظر هذا العضو؟",
            isPresented: $confirmBlock,
            titleVisibility: .visible
        ) {
            Button("حظر العضو", role: .destructive) {
                Task { await block() }
            }
            Button("إلغاء", role: .cancel) {}
        } message: {
            Text("سيُمنع البحث والوصول المتبادل للملف والرسائل والدعوات وفق قواعد السعد.")
        }
        .sheet(item: $conversation) { value in
            NavigationStack {
                ChatView(conversation: value)
            }
        }
        .sheet(item: $reportTarget) { target in
            ReportSheet(target: target)
        }
    }

    private func detailRow(_ title: String, value: String?) -> some View {
        HStack {
            Text(title)
                .foregroundStyle(.secondary)
            Spacer()
            Text((value?.isEmpty == false ? value : nil) ?? "غير ظاهر")
        }
    }

    private func genderLabel(_ value: String?) -> String? {
        switch value {
        case "MALE": return "ذكر"
        case "FEMALE": return "أنثى"
        default: return nil
        }
    }

    private func load() async {
        loading = true
        defer { loading = false }
        do {
            profile = try await APIClient.shared.memberProfile(publicId: publicId)
            message = ""
        } catch {
            profile = nil
            message = error.localizedDescription
        }
    }

    private func openChat() async {
        working = true
        message = ""
        defer { working = false }
        do {
            conversation = try await APIClient.shared.openDirectConversation(publicId: publicId)
        } catch {
            message = error.localizedDescription
        }
    }

    private func block() async {
        working = true
        message = ""
        defer { working = false }
        do {
            _ = try await APIClient.shared.blockMember(publicId: publicId)
            blocked = true
            conversation = nil
            profile = nil
            message = "تم حظر العضو. يمكنك إدارة الحسابات المحظورة من إعدادات الحساب."
        } catch {
            message = error.localizedDescription
        }
    }
}
