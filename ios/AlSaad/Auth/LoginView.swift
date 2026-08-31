import SwiftUI

struct LoginView: View {
    @EnvironmentObject private var session: SessionStore
    @State private var identifier = ""
    @State private var password = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 24) {
                    VStack(spacing: 12) {
                        // الشعار المعتمد: كلمة «السعد» جزء من التكوين نفسه.
                        AlSaadApprovedLogo(width: 156)

                        Text("منصة إسلامية متكاملة")
                            .font(.subheadline.weight(.medium))
                            .foregroundStyle(AlSaadBrand.emeraldDeep.opacity(0.78))
                    }
                    .padding(.top, 46)

                    VStack(spacing: 16) {
                        TextField("اسم المستخدم أو البريد الإلكتروني", text: $identifier)
                            .textContentType(.username)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .textFieldStyle(.roundedBorder)

                        SecureField("كلمة المرور", text: $password)
                            .textContentType(.password)
                            .textFieldStyle(.roundedBorder)

                        if !session.message.isEmpty {
                            Text(session.message)
                                .font(.footnote)
                                .foregroundStyle(AlSaadBrand.danger)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }

                        Button {
                            // SessionStore keeps the legacy parameter label during the
                            // rolling rollout; Backend treats its value as username/email.
                            Task { await session.login(email: identifier, password: password) }
                        } label: {
                            HStack(spacing: 9) {
                                if session.busy {
                                    ProgressView()
                                        .tint(.white)
                                }
                                Text(session.busy ? "جارٍ الدخول…" : "دخول إلى السعد")
                            }
                        }
                        .buttonStyle(AlSaadPrimaryButtonStyle())
                        .disabled(session.busy || identifier.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || password.isEmpty)
                    }
                    .alSaadCard()
                }
                .padding(20)
            }
            .background(AlSaadBrand.ivory.opacity(0.42))
            .navigationBarHidden(true)
        }
    }
}
