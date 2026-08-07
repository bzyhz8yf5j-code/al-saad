import SwiftUI

struct OwnReportsList: View {
    let reports: [OwnAbuseReport]

    var body: some View {
        List {
            if reports.isEmpty {
                ContentUnavailableView(
                    "لا توجد بلاغات",
                    systemImage: "checkmark.shield",
                    description: Text("البلاغات التي قدمتها ستظهر هنا مع حالتها فقط.")
                )
            } else {
                ForEach(reports) { report in
                    VStack(alignment: .leading, spacing: 7) {
                        HStack {
                            Text(ModerationLabels.target(report.targetType))
                                .font(.headline)
                            Spacer()
                            Text(ModerationLabels.status(report.status))
                                .font(.caption.bold())
                                .foregroundStyle(Color.secondary)
                        }
                        Text(ModerationLabels.reason(report.reason))
                            .font(.subheadline)
                        if let details = report.details, !details.isEmpty {
                            Text(details)
                                .font(.footnote)
                                .foregroundStyle(Color.secondary)
                                .lineLimit(4)
                        }
                        Text(ModerationLabels.date(report.createdAt))
                            .font(.caption2)
                            .foregroundStyle(Color.secondary)
                    }
                    .padding(.vertical, 4)
                }
            }
        }
    }
}

struct ModerationDecisionsList: View {
    let decisions: [MemberModerationDecision]
    let workingId: String?
    let onAppeal: (MemberModerationDecision) -> Void

    var body: some View {
        List {
            if decisions.isEmpty {
                ContentUnavailableView(
                    "لا توجد قرارات إشرافية",
                    systemImage: "shield.checkered",
                    description: Text("أي قرار إشرافي يخص حسابك سيظهر هنا دون كشف بيانات المبلّغ أو المراجع.")
                )
            } else {
                ForEach(decisions) { decision in
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Text(ModerationLabels.target(decision.targetType))
                                .font(.headline)
                            Spacer()
                            if decision.overturnedAt != nil {
                                Text("تم إلغاء القرار")
                                    .font(.caption.bold())
                                    .foregroundStyle(Color.green)
                            }
                        }

                        Text(ModerationLabels.action(decision.resolutionAction))
                            .font(.subheadline.weight(.semibold))
                        Text("السبب: \(ModerationLabels.reason(decision.reason))")
                            .font(.footnote)
                            .foregroundStyle(Color.secondary)

                        if let resolvedAt = decision.resolvedAt {
                            Text("تاريخ القرار: \(ModerationLabels.date(resolvedAt))")
                                .font(.caption2)
                                .foregroundStyle(Color.secondary)
                        }

                        if decision.appealEligible {
                            if let deadline = decision.appealDeadline {
                                Text("مهلة الاعتراض حتى \(ModerationLabels.date(deadline))")
                                    .font(.caption)
                                    .foregroundStyle(Color.secondary)
                            }
                            Button("تقديم اعتراض") {
                                onAppeal(decision)
                            }
                            .buttonStyle(.borderedProminent)
                            .disabled(workingId != nil)
                        } else if let appeal = decision.appeal {
                            Text("يوجد اعتراض: \(ModerationLabels.appealStatus(appeal.status))")
                                .font(.caption)
                                .foregroundStyle(Color.secondary)
                        }
                    }
                    .padding(.vertical, 5)
                }
            }
        }
    }
}

struct ModerationAppealsList: View {
    let appeals: [MemberModerationAppeal]
    let workingId: String?
    let onWithdraw: (MemberModerationAppeal) -> Void

    var body: some View {
        List {
            if appeals.isEmpty {
                ContentUnavailableView(
                    "لا توجد اعتراضات",
                    systemImage: "doc.text.magnifyingglass",
                    description: Text("الاعتراضات التي تقدمها على القرارات المؤهلة ستظهر هنا.")
                )
            } else {
                ForEach(appeals) { appeal in
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Text(ModerationLabels.action(appeal.report.resolutionAction))
                                .font(.headline)
                            Spacer()
                            Text(ModerationLabels.appealStatus(appeal.status))
                                .font(.caption.bold())
                                .foregroundStyle(Color.secondary)
                        }

                        Text(appeal.reason)
                            .font(.subheadline)
                            .lineLimit(5)
                        Text("أُرسل: \(ModerationLabels.date(appeal.submittedAt))")
                            .font(.caption2)
                            .foregroundStyle(Color.secondary)

                        if let note = appeal.outcomeNote, !note.isEmpty {
                            Text(note)
                                .font(.footnote)
                                .foregroundStyle(Color.secondary)
                                .padding(.top, 2)
                        }

                        if appeal.status == "OPEN" {
                            Button("سحب الاعتراض", role: .destructive) {
                                onWithdraw(appeal)
                            }
                            .disabled(workingId != nil)
                        }
                    }
                    .padding(.vertical, 5)
                }
            }
        }
    }
}

struct AppealReasonView: View {
    let decision: MemberModerationDecision
    let onSubmit: (String) async -> Bool

    @Environment(\.dismiss) private var dismiss
    @State private var reason = ""
    @State private var saving = false
    @State private var message = ""

    var body: some View {
        NavigationStack {
            Form {
                Section("القرار") {
                    LabeledContent("النوع", value: ModerationLabels.target(decision.targetType))
                    LabeledContent("الإجراء", value: ModerationLabels.action(decision.resolutionAction))
                }

                Section("سبب الاعتراض") {
                    TextEditor(text: $reason)
                        .frame(minHeight: 150)
                    Text("اكتب ما يساعد المراجع على فهم اعتراضك، وتجنب إضافة بيانات شخصية لا حاجة لها.")
                        .font(.caption)
                        .foregroundStyle(Color.secondary)
                }

                if !message.isEmpty {
                    Section {
                        Text(message)
                            .font(.footnote)
                            .foregroundStyle(Color.red)
                    }
                }
            }
            .navigationTitle("اعتراض على القرار")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("إلغاء") { dismiss() }
                        .disabled(saving)
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("إرسال") {
                        Task { await submit() }
                    }
                    .disabled(saving || reason.trimmingCharacters(in: .whitespacesAndNewlines).count < 10)
                }
            }
        }
    }

    private func submit() async {
        saving = true
        message = ""
        defer { saving = false }
        if await onSubmit(reason) {
            dismiss()
        } else {
            message = "تعذر إرسال الاعتراض. تحقق من النص وحاول مجدداً."
        }
    }
}

enum ModerationLabels {
    static func target(_ value: String) -> String {
        switch value {
        case "USER": return "عضو"
        case "DIRECT_MESSAGE": return "رسالة خاصة"
        case "MEMBER_GROUP": return "مجموعة"
        default: return value
        }
    }

    static func reason(_ value: String) -> String {
        AbuseReportReason(rawValue: value)?.arabicName ?? value
    }

    static func status(_ value: String) -> String {
        switch value {
        case "OPEN": return "مفتوح"
        case "IN_REVIEW": return "قيد المراجعة"
        case "RESOLVED": return "تمت المعالجة"
        case "DISMISSED": return "مرفوض"
        default: return value
        }
    }

    static func appealStatus(_ value: String) -> String {
        switch value {
        case "OPEN": return "مفتوح"
        case "IN_REVIEW": return "قيد المراجعة"
        case "UPHELD": return "تم تأييد القرار"
        case "OVERTURNED": return "تم إلغاء القرار"
        case "WITHDRAWN": return "مسحوب"
        default: return value
        }
    }

    static func action(_ value: String?) -> String {
        switch value {
        case "WARNING": return "تنبيه"
        case "CONTENT_REMOVED": return "إزالة محتوى"
        case "USER_SUSPENDED": return "تعليق الحساب"
        case "GROUP_ARCHIVED": return "أرشفة مجموعة"
        case "NONE": return "لا إجراء"
        default: return "قرار إشرافي"
        }
    }

    static func date(_ value: String) -> String {
        guard let date = parseAlSaadISO8601(value) else { return value }
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "ar_IQ")
        formatter.dateStyle = .medium
        formatter.timeStyle = .short
        return formatter.string(from: date)
    }
}
