import SwiftUI

struct LoginView: View {
    private enum LoginMode: String, CaseIterable, Identifiable {
        case identity
        case phone
        var id: String { rawValue }
        var label: String { self == .identity ? "اسم المستخدم / البريد" : "رقم الهاتف" }
    }

    @EnvironmentObject private var session: SessionStore
    @Environment(\.colorScheme) private var colorScheme
    @State private var mode: LoginMode = .identity
    @State private var identifier = ""
    @State private var phoneLocal = ""
    @State private var phoneCountry: PhoneCountry = .iraq
    @State private var password = ""

    private var resolvedIdentifier: String {
        switch mode {
        case .identity:
            identifier.trimmingCharacters(in: .whitespacesAndNewlines)
        case .phone:
            phoneCountry.e164(localNumber: phoneLocal)
        }
    }

    private var canSubmit: Bool {
        !session.busy
            && !password.isEmpty
            && (mode == .phone ? PhoneCountry.isValidE164(resolvedIdentifier) : !resolvedIdentifier.isEmpty)
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 24) {
                    VStack(spacing: 12) {
                        AlSaadApprovedLogo(width: 156)

                        Text("منصة إسلامية متكاملة")
                            .font(.subheadline.weight(.medium))
                            .foregroundStyle(colorScheme == .dark ? AlSaadBrand.ivory : AlSaadBrand.ink)
                    }
                    .padding(.top, 46)

                    VStack(spacing: 16) {
                        Picker("طريقة الدخول", selection: $mode) {
                            ForEach(LoginMode.allCases) { value in
                                Text(value.label).tag(value)
                            }
                        }
                        .pickerStyle(.segmented)

                        if mode == .phone {
                            phoneField
                        } else {
                            TextField("اسم المستخدم أو البريد الإلكتروني", text: $identifier)
                                .textContentType(.username)
                                .textInputAutocapitalization(.never)
                                .autocorrectionDisabled()
                                .textFieldStyle(.roundedBorder)
                        }

                        SecureField("كلمة المرور", text: $password)
                            .textContentType(.password)
                            .textFieldStyle(.roundedBorder)

                        NavigationLink {
                            PasswordRecoveryView()
                        } label: {
                            Text("نسيت كلمة المرور؟ استعد حسابك")
                                .font(.footnote.bold())
                                .foregroundStyle(colorScheme == .dark ? AlSaadBrand.goldLight : AlSaadBrand.navy)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }

                        if !session.message.isEmpty {
                            Text(session.message)
                                .font(.footnote)
                                .foregroundStyle(AlSaadBrand.danger)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }

                        Button {
                            Task { await session.login(identifier: resolvedIdentifier, password: password) }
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
                        .disabled(!canSubmit)

                        NavigationLink {
                            RegisterView()
                        } label: {
                            Text("إنشاء حساب جديد")
                                .font(.subheadline.bold())
                                .foregroundStyle(colorScheme == .dark ? AlSaadBrand.goldLight : AlSaadBrand.navy)
                                .frame(maxWidth: .infinity)
                        }
                    }
                    .alSaadCard()
                }
                .padding(20)
            }
            .background(colorScheme == .dark ? AlSaadBrand.night : AlSaadBrand.ivory.opacity(0.42))
            .navigationBarHidden(true)
        }
    }

    private var phoneField: some View {
        VStack(alignment: .leading, spacing: 8) {
            Menu {
                Picker("الدولة", selection: $phoneCountry) {
                    ForEach(PhoneCountry.supported) { country in
                        Text("\(country.flag) \(country.nameAr) \(country.dialCode)")
                            .tag(country)
                    }
                }
            } label: {
                HStack {
                    Text("\(phoneCountry.flag) \(phoneCountry.nameAr)")
                    Spacer()
                    Text(phoneCountry.dialCode)
                        .font(.body.monospacedDigit().bold())
                    Image(systemName: "chevron.down")
                        .font(.caption.bold())
                }
                .foregroundStyle(AlSaadBrand.ink)
                .padding(.horizontal, 13)
                .frame(minHeight: 46)
                .background(.white, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                .overlay {
                    RoundedRectangle(cornerRadius: 10, style: .continuous)
                        .stroke(Color.secondary.opacity(0.22), lineWidth: 1)
                }
            }

            HStack(spacing: 9) {
                Text(phoneCountry.dialCode)
                    .font(.body.monospacedDigit().bold())
                    .foregroundStyle(AlSaadBrand.emeraldDeep)
                    .padding(.horizontal, 10)
                    .frame(minHeight: 44)
                    .background(AlSaadBrand.ivory, in: RoundedRectangle(cornerRadius: 9, style: .continuous))

                TextField("رقم الهاتف بدون مفتاح الدولة", text: $phoneLocal)
                    .keyboardType(.phonePad)
                    .textContentType(.telephoneNumber)
                    .textFieldStyle(.roundedBorder)
                    .environment(\.layoutDirection, .leftToRight)
            }

            Text("اختر علم الدولة؛ يظهر المفتاح تلقائيًا حتى لا تحتاج إلى حفظه.")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
    }
}
