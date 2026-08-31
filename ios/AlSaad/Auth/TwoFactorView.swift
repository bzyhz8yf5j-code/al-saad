import SwiftUI

struct TwoFactorView: View {
    @EnvironmentObject private var session: SessionStore
    @State private var code = ""

    var body: some View {
        NavigationStack {
            VStack(spacing: 22) {
                AlSaadApprovedLogo(width: 112)

                Image(systemName: "lock.shield.fill")
                    .font(.system(size: 42))
                    .foregroundStyle(AlSaadBrand.emerald)

                Text("التحقق بخطوتين")
                    .font(.title.bold())
                    .foregroundStyle(AlSaadBrand.ink)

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
                        .foregroundStyle(AlSaadBrand.danger)
                }

                Button {
                    Task { await session.verifyTwoFactor(code: code) }
                } label: {
                    Text(session.busy ? "جارٍ التحقق…" : "تأكيد الدخول")
                }
                .buttonStyle(AlSaadPrimaryButtonStyle())
                .disabled(session.busy || code.trimmingCharacters(in: .whitespacesAndNewlines).count < 6)

                Button("العودة إلى تسجيل الدخول") {
                    session.cancelTwoFactor()
                }
                .buttonStyle(AlSaadSecondaryButtonStyle())
                .disabled(session.busy)

                Spacer()
            }
            .padding(24)
            .background(AlSaadBrand.ivory.opacity(0.42))
            .navigationBarHidden(true)
        }
    }
}
