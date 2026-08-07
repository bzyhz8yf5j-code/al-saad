import SwiftUI

struct LoginView: View {
    @EnvironmentObject private var session: SessionStore
    @State private var email = ""
    @State private var password = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 24) {
                    VStack(spacing: 8) {
                        Image(systemName: "moon.stars.fill")
                            .font(.system(size: 48))
                            .foregroundStyle(.tint)
                        Text("السعد")
                            .font(.largeTitle.bold())
                        Text("وقف رقمي وأثر باقٍ")
                            .foregroundStyle(.secondary)
                    }
                    .padding(.top, 56)

                    VStack(spacing: 16) {
                        TextField("البريد الإلكتروني", text: $email)
                            .textContentType(.emailAddress)
                            .keyboardType(.emailAddress)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .textFieldStyle(.roundedBorder)

                        SecureField("كلمة المرور", text: $password)
                            .textContentType(.password)
                            .textFieldStyle(.roundedBorder)

                        if !session.message.isEmpty {
                            Text(session.message)
                                .font(.footnote)
                                .foregroundStyle(.red)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }

                        Button {
                            Task { await session.login(email: email, password: password) }
                        } label: {
                            HStack {
                                if session.busy { ProgressView().tint(.white) }
                                Text(session.busy ? "جارٍ الدخول…" : "دخول إلى السعد")
                                    .fontWeight(.semibold)
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 10)
                        }
                        .buttonStyle(.borderedProminent)
                        .disabled(session.busy || email.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || password.isEmpty)
                    }
                    .padding(20)
                    .background(.background, in: RoundedRectangle(cornerRadius: 22, style: .continuous))
                    .shadow(color: .black.opacity(0.05), radius: 20, y: 8)
                }
                .padding(20)
            }
            .navigationBarHidden(true)
        }
    }
}
