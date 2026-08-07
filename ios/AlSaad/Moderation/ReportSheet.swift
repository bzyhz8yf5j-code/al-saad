import SwiftUI

enum ReportTarget: Identifiable, Sendable {
    case user(publicId: String, name: String)
    case message(publicId: String)
    case group(publicId: String, name: String)

    var id: String {
        switch self {
        case .user(let publicId, _): "user:\(publicId)"
        case .message(let publicId): "message:\(publicId)"
        case .group(let publicId, _): "group:\(publicId)"
        }
    }

    var title: String {
        switch self {
        case .user(_, let name): "الإبلاغ عن \(name)"
        case .message: "الإبلاغ عن الرسالة"
        case .group(_, let name): "الإبلاغ عن \(name)"
        }
    }
}

@MainActor
struct ReportSheet: View {
    let target: ReportTarget
    var onSubmitted: (() -> Void)?

    @Environment(\.dismiss) private var dismiss
    @State private var reason: AbuseReportReason = .inappropriateContent
    @State private var details = ""
    @State private var sending = false
    @State private var message = ""

    var body: some View {
        NavigationStack {
            Form {
                Section("سبب البلاغ") {
                    Picker("السبب", selection: $reason) {
                        ForEach(AbuseReportReason.allCases, id: \.rawValue) { value in
                            Text(value.arabicName).tag(value)
                        }
                    }
                }

                Section("تفاصيل إضافية") {
                    TextField("اكتب تفاصيل تساعد المراجع على فهم البلاغ", text: $details, axis: .vertical)
                        .lineLimit(4...9)
                    Text("لا تُرسل بيانات شخصية حساسة. سيحتفظ السعد بالحد الأدنى اللازم للمراجعة.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }

                if !message.isEmpty {
                    Section {
                        Text(message)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }
            }
            .navigationTitle(target.title)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("إلغاء") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(sending ? "جارٍ الإرسال…" : "إرسال") {
                        Task { await submit() }
                    }
                    .disabled(sending || invalidDetails)
                }
            }
        }
    }

    private var invalidDetails: Bool {
        let clean = details.trimmingCharacters(in: .whitespacesAndNewlines)
        return !clean.isEmpty && clean.count < 3
    }

    private func submit() async {
        sending = true
        message = ""
        defer { sending = false }

        do {
            let result: AbuseReportResult
            switch target {
            case .user(let publicId, _):
                result = try await APIClient.shared.reportUser(
                    publicId: publicId,
                    reason: reason,
                    details: details
                )
            case .message(let publicId):
                result = try await APIClient.shared.reportMessage(
                    publicId: publicId,
                    reason: reason,
                    details: details
                )
            case .group(let publicId, _):
                result = try await APIClient.shared.reportGroup(
                    publicId: publicId,
                    reason: reason,
                    details: details
                )
            }

            message = result.duplicate
                ? "يوجد بلاغ نشط سابق عن هذا الهدف، وتم إرجاعه بدلاً من إنشاء بلاغ مكرر."
                : "تم إرسال البلاغ إلى فريق المراجعة."
            onSubmitted?()
            try? await Task.sleep(nanoseconds: 800_000_000)
            dismiss()
        } catch {
            message = error.localizedDescription
        }
    }
}
