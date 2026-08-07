import SwiftUI

@MainActor
struct ModerationHistoryView: View {
    @StateObject private var store = ModerationHistoryStore()
    @State private var section = 0
    @State private var appealDecision: MemberModerationDecision?

    var body: some View {
        VStack(spacing: 0) {
            Picker("البلاغات والاعتراضات", selection: $section) {
                Text("بلاغاتي").tag(0)
                Text("قرارات تخصني").tag(1)
                Text("اعتراضاتي").tag(2)
            }
            .pickerStyle(.segmented)
            .padding(.horizontal, 14)
            .padding(.vertical, 10)

            if !store.message.isEmpty {
                Text(store.message)
                    .font(.footnote)
                    .foregroundStyle(Color.secondary)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 16)
                    .padding(.bottom, 6)
            }

            content
        }
        .navigationTitle("البلاغات والاعتراضات")
        .navigationBarTitleDisplayMode(.inline)
        .task { await store.load() }
        .refreshable { await store.load() }
        .sheet(item: $appealDecision) { decision in
            AppealReasonView(decision: decision) { reason in
                await store.submitAppeal(reportPublicId: decision.publicId, reason: reason)
            }
        }
    }

    @ViewBuilder
    private var content: some View {
        if store.loading && store.reports.isEmpty && store.decisions.isEmpty && store.appeals.isEmpty {
            Spacer()
            ProgressView("جارٍ تحميل السجل…")
            Spacer()
        } else {
            switch section {
            case 0:
                OwnReportsList(reports: store.reports)
            case 1:
                ModerationDecisionsList(
                    decisions: store.decisions,
                    workingId: store.workingId,
                    onAppeal: { appealDecision = $0 }
                )
            default:
                ModerationAppealsList(
                    appeals: store.appeals,
                    workingId: store.workingId,
                    onWithdraw: { appeal in
                        Task { await store.withdraw(appeal) }
                    }
                )
            }
        }
    }
}
