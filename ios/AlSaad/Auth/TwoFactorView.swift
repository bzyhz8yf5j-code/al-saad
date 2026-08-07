import SwiftUI

struct TwoFactorView: View {
    @EnvironmentObject private var session: SessionStore
    @State private var code = ""

    var body: some View {
        NavigationStack {
            VStack(spacing: 22) {
                Image(systemName: "lock.shield.fill")
                    .font(.system(size: 46))
                    .foregroundStyle(.tint)

                Text("التحقق بخطوتين")
                    .font(.title.bold())

                Text("أدخل الرمز من تطبيق المصادقة أو أحد رموز الاسترداد.")
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)

                TextField("رمز التحقق", text: $code)
                    .textContentType(.oneTimeCode)
                    .keyboardType(.asciiCapable)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .textFieldStyle(.roundedBorder)

                if !session.message.isEmpty {
                    Text(session.message)
                        .font(.footnote)
                        .foregroundStyle(.red)
                }

                Button {
                    Task { await session.verifyTwoFactor(code: code) }
                } label: {
                    Text(session.busy ? "جارٍ التحقق…" : "تأكيد الدخول")
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 8)
                }
                .buttonStyle(.borderedProminent)
                .disabled(session.busy || code.trimmingCharacters(in: .whitespacesAndNewlines).count < 6)

                Button("العودة إلى تسجيل الدخول") {
                    session.cancelTwoFactor()
                }
                .buttonStyle(.borderless)
                .disabled(session.busy)

                Spacer()
            }
            .padding(24)
            .navigationBarHidden(true)
        }
    }
}
