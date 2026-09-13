import SwiftUI

struct PasswordRecoveryView: View {
    private enum RecoveryMode: String, CaseIterable, Identifiable {
        case identity
        case phone
        var id: String { rawValue }
        var label: String { self == .identity ? "اسم المستخدم / البريد" : "رقم الهاتف" }
    }

    private enum Step { case request, reset, done }

    @Environment(\.dismiss) private var dismiss
    @State private var mode: RecoveryMode = .identity
    @State private var step: Step = .request
    @State private var identity = ""
    @State private var phoneLocal = ""
    @State private var phoneCountry: PhoneCountry = .iraq
    @State private var code = ""
    @State private var password = ""
    @State private var confirmation = ""
    @State private var busy = false
    @State private var message = ""
    @State private var failed = false

    private var resolvedIdentifier: String {
        mode == .phone
            ? phoneCountry.e164(localNumber: phoneLocal)
            : identity.trimmingCharacters(in: .whitespacesAndNewlines)
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 20) {
                AlSaadApprovedLogo(width: 132)
                    .padding(.top, 20)

                VStack(alignment: .leading, spacing: 16) {
                    Text(title)
                        .font(.title3.bold())
                        .foregroundStyle(AlSaadBrand.emeraldDeep)
                    Text(subtitle)
                        .font(.subheadline)
                        .foregroundStyle(.secondary)

                    switch step {
                    case .request: requestContent
                    case .reset: resetContent
                    case .done: doneContent
                    }

                    if !message.isEmpty {
                        Text(message)
                            .font(.footnote)
                            .foregroundStyle(failed ? AlSaadBrand.danger : AlSaadBrand.emeraldDeep)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }
                }
                .alSaadCard()
            }
            .padding(20)
        }
        .background(AlSaadBrand.ivory.opacity(0.42))
        .navigationTitle("استعادة الحساب")
        .navigationBarTitleDisplayMode(.inline)
    }

    private var title: String {
        switch step {
        case .request: "استعادة حساب السعد"
        case .reset: "أدخل رمز الاستعادة"
        case .done: "حسابك جاهز للدخول"
        }
    }

    private var subtitle: String {
        switch step {
        case .request: "لن نكشف ما إذا كان الحساب موجوداً. إذا كانت البيانات صحيحة سيصل رمز إلى وسيلة الاتصال المرتبطة به."
        case .reset: "الرمز صالح لمدة 10 دقائق. اختر بعده كلمة مرور جديدة لا تقل عن 10 أحرف."
        case .done: "تم تغيير كلمة المرور وإلغاء الجلسات القديمة لحماية حسابك."
        }
    }

    @ViewBuilder
    private var requestContent: some View {
        Picker("طريقة الاستعادة", selection: $mode) {
            ForEach(RecoveryMode.allCases) { value in
                Text(value.label).tag(value)
            }
        }
        .pickerStyle(.segmented)

        if mode == .phone {
            phoneField
        } else {
            TextField("اسم المستخدم أو البريد الإلكتروني", text: $identity)
                .textContentType(.username)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .textFieldStyle(.roundedBorder)
        }

        Button {
            Task { await requestCode() }
        } label: {
            HStack {
                if busy { ProgressView().tint(.white) }
                Text(busy ? "جارٍ الإرسال…" : "إرسال رمز الاستعادة")
            }
        }
        .buttonStyle(AlSaadPrimaryButtonStyle())
        .disabled(busy || resolvedIdentifier.count < 3)
    }

    @ViewBuilder
    private var resetContent: some View {
        TextField("رمز الاستعادة المكون من 6 أرقام", text: $code)
            .keyboardType(.numberPad)
            .textContentType(.oneTimeCode)
            .textFieldStyle(.roundedBorder)
            .onChange(of: code) { _, value in
                code = String(value.filter(\.isNumber).prefix(6))
            }

        SecureField("كلمة المرور الجديدة", text: $password)
            .textContentType(.newPassword)
            .textFieldStyle(.roundedBorder)
        SecureField("تأكيد كلمة المرور", text: $confirmation)
            .textContentType(.newPassword)
            .textFieldStyle(.roundedBorder)

        Button {
            Task { await completeReset() }
        } label: {
            HStack {
                if busy { ProgressView().tint(.white) }
                Text(busy ? "جارٍ التغيير…" : "تغيير كلمة المرور")
            }
        }
        .buttonStyle(AlSaadPrimaryButtonStyle())
        .disabled(busy || code.count != 6 || password.count < 10 || confirmation.isEmpty)

        Button("تغيير الحساب") {
            step = .request
            code = ""
            password = ""
            confirmation = ""
            message = ""
        }
        .font(.subheadline.bold())
        .foregroundStyle(AlSaadBrand.emerald)
    }

    private var doneContent: some View {
        Button("العودة إلى تسجيل الدخول") { dismiss() }
            .buttonStyle(AlSaadPrimaryButtonStyle())
    }

    private var phoneField: some View {
        VStack(alignment: .leading, spacing: 8) {
            Menu {
                Picker("الدولة", selection: $phoneCountry) {
                    ForEach(PhoneCountry.supported) { country in
                        Text("\(country.flag) \(country.nameAr) \(country.dialCode)").tag(country)
                    }
                }
            } label: {
                HStack {
                    Text("\(phoneCountry.flag) \(phoneCountry.nameAr)")
                    Spacer()
                    Text(phoneCountry.dialCode).font(.body.monospacedDigit().bold())
                    Image(systemName: "chevron.down").font(.caption.bold())
                }
                .foregroundStyle(AlSaadBrand.ink)
                .padding(.horizontal, 13)
                .frame(minHeight: 46)
                .background(.white, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
            }
            HStack(spacing: 9) {
                Text(phoneCountry.dialCode)
                    .font(.body.monospacedDigit().bold())
                    .foregroundStyle(AlSaadBrand.emeraldDeep)
                TextField("رقم الهاتف", text: $phoneLocal)
                    .keyboardType(.phonePad)
                    .textContentType(.telephoneNumber)
                    .textFieldStyle(.roundedBorder)
                    .environment(\.layoutDirection, .leftToRight)
            }
        }
    }

    @MainActor
    private func requestCode() async {
        guard !busy else { return }
        if mode == .phone && !PhoneCountry.isValidE164(resolvedIdentifier) {
            failed = true
            message = "تأكد من رقم الهاتف بعد اختيار الدولة."
            return
        }
        busy = true
        failed = false
        message = ""
        defer { busy = false }
        do {
            _ = try await APIClient.shared.requestPasswordRecovery(identifier: resolvedIdentifier)
            step = .reset
            message = "إذا كان الحساب موجوداً وقابلاً للاستعادة، أرسلنا رمزاً إلى وسيلة الاتصال المرتبطة به."
        } catch {
            failed = true
            message = error.localizedDescription
        }
    }

    @MainActor
    private func completeReset() async {
        guard !busy else { return }
        guard password == confirmation else {
            failed = true
            message = "كلمتا المرور غير متطابقتين."
            return
        }
        busy = true
        failed = false
        message = ""
        defer { busy = false }
        do {
            _ = try await APIClient.shared.resetPassword(
                identifier: resolvedIdentifier,
                code: code,
                newPassword: password
            )
            step = .done
            message = "تم تغيير كلمة المرور وإغلاق الجلسات القديمة."
        } catch {
            failed = true
            message = error.localizedDescription
        }
    }
}
