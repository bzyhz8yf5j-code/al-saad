import SwiftUI

struct RegisterView: View {
    private enum Step: Int {
        case account = 1
        case profile = 2
    }

    private enum ContactMode: String, CaseIterable, Identifiable {
        case phone
        case email
        var id: String { rawValue }
        var label: String { self == .phone ? "رقم الهاتف" : "البريد الإلكتروني" }
    }

    private enum GenderChoice: String, CaseIterable, Identifiable {
        case male = "MALE"
        case female = "FEMALE"
        var id: String { rawValue }
        var label: String { self == .male ? "ذكر" : "أنثى" }
    }

    @EnvironmentObject private var session: SessionStore
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    @State private var step: Step = .account
    @State private var contactMode: ContactMode = .phone
    @State private var phoneCountry: PhoneCountry = .iraq
    @State private var profileCountry: PhoneCountry = .iraq
    @State private var phoneLocal = ""
    @State private var email = ""
    @State private var username = ""
    @State private var fullName = ""
    @State private var gender: GenderChoice = .male
    @State private var birthDate = Calendar.current.date(byAdding: .year, value: -18, to: Date()) ?? Date()
    @State private var city = ""
    @State private var password = ""
    @State private var confirmation = ""
    @State private var agreedToTerms = false
    @State private var localMessage = ""

    private var normalizedPhone: String {
        phoneCountry.e164(localNumber: phoneLocal)
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 18) {
                VStack(spacing: 8) {
                    AlSaadApprovedLogo(width: 112)
                    Text("ابدأ بالسعد")
                        .font(.title2.bold())
                        .foregroundStyle(AlSaadBrand.ink)
                    Text(step == .account ? "حسابك أولاً، ثم نخصص التجربة لك." : "ثلاث معلومات تساعد السعد على أن يبدأ معك بشكل أنسب.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                }

                progress

                Group {
                    if step == .account {
                        accountStep
                            .transition(.opacity)
                    } else {
                        profileStep
                            .transition(.opacity)
                    }
                }
                .animation(reduceMotion ? nil : .easeInOut(duration: 0.18), value: step)
            }
            .padding(20)
        }
        .background(AlSaadBrand.ivory.opacity(0.42))
        .navigationTitle("حساب جديد")
        .navigationBarTitleDisplayMode(.inline)
    }

    private var progress: some View {
        HStack(spacing: 10) {
            progressItem(number: 1, title: "الحساب", active: step == .account, complete: step == .profile)
            Capsule()
                .fill(step == .profile ? AlSaadBrand.emerald.opacity(0.5) : Color.secondary.opacity(0.18))
                .frame(height: 2)
            progressItem(number: 2, title: "التخصيص", active: step == .profile, complete: false)
        }
        .padding(.horizontal, 4)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(step == .account ? "الخطوة الأولى من خطوتين: الحساب" : "الخطوة الثانية من خطوتين: التخصيص")
    }

    private func progressItem(number: Int, title: String, active: Bool, complete: Bool) -> some View {
        HStack(spacing: 7) {
            Text("\(number)")
                .font(.caption.bold())
                .foregroundStyle(active || complete ? Color.white : Color.secondary)
                .frame(width: 28, height: 28)
                .background(active || complete ? AlSaadBrand.emerald : Color.secondary.opacity(0.1), in: Circle())
            Text(title)
                .font(.caption.bold())
                .foregroundStyle(active || complete ? AlSaadBrand.ink : Color.secondary)
        }
    }

    private var accountStep: some View {
        VStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 5) {
                Text("بيانات الدخول")
                    .font(.headline)
                    .foregroundStyle(AlSaadBrand.ink)
                Text("نطلب فقط ما تحتاجه لإنشاء الحساب والدخول إليه بسهولة.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            TextField("الاسم الكامل", text: $fullName)
                .textContentType(.name)
                .textFieldStyle(.roundedBorder)

            TextField("اسم المستخدم", text: $username)
                .textContentType(.username)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .textFieldStyle(.roundedBorder)

            Picker("طريقة التسجيل", selection: $contactMode) {
                ForEach(ContactMode.allCases) { mode in
                    Text(mode.label).tag(mode)
                }
            }
            .pickerStyle(.segmented)

            if contactMode == .phone {
                phoneField
                TextField("بريد إلكتروني للاستعادة (اختياري)", text: $email)
                    .textContentType(.emailAddress)
                    .keyboardType(.emailAddress)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .textFieldStyle(.roundedBorder)
                Text("أضف بريداً للاستعادة عند عدم توفر الرسائل النصية. يمكنك الدخول برقم الهاتف وكلمة المرور.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            } else {
                TextField("البريد الإلكتروني", text: $email)
                    .textContentType(.emailAddress)
                    .keyboardType(.emailAddress)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                    .textFieldStyle(.roundedBorder)
            }

            SecureField("كلمة المرور — 10 أحرف على الأقل", text: $password)
                .textContentType(.newPassword)
                .textFieldStyle(.roundedBorder)

            SecureField("تأكيد كلمة المرور", text: $confirmation)
                .textContentType(.newPassword)
                .textFieldStyle(.roundedBorder)

            messageView

            Button {
                continueToProfile()
            } label: {
                Label("متابعة التخصيص", systemImage: "arrow.left")
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(AlSaadPrimaryButtonStyle())
        }
        .alSaadCard()
    }

    private var profileStep: some View {
        VStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 5) {
                Text("تخصيص البداية")
                    .font(.headline)
                    .foregroundStyle(AlSaadBrand.ink)
                Text("يمكنك لاحقاً التحكم بما يظهر للآخرين من إعدادات الخصوصية.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)

            Picker("الجنس", selection: $gender) {
                ForEach(GenderChoice.allCases) { value in
                    Text(value.label).tag(value)
                }
            }
            .pickerStyle(.segmented)

            DatePicker("تاريخ الميلاد", selection: $birthDate, in: ...Date(), displayedComponents: .date)
                .datePickerStyle(.compact)

            Menu {
                Picker("الدولة", selection: $profileCountry) {
                    ForEach(PhoneCountry.supported) { country in
                        Text("\(country.flag) \(country.nameAr)")
                            .tag(country)
                    }
                }
            } label: {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("الدولة")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                        Text("\(profileCountry.flag) \(profileCountry.nameAr)")
                            .font(.body.weight(.semibold))
                    }
                    Spacer()
                    Image(systemName: "chevron.down")
                        .font(.caption.bold())
                        .foregroundStyle(AlSaadBrand.emerald)
                }
                .foregroundStyle(AlSaadBrand.ink)
                .padding(.horizontal, 13)
                .frame(minHeight: 50)
                .background(.white, in: RoundedRectangle(cornerRadius: 11, style: .continuous))
                .overlay {
                    RoundedRectangle(cornerRadius: 11, style: .continuous)
                        .stroke(Color.secondary.opacity(0.2), lineWidth: 1)
                }
            }

            TextField("المدينة — اختياري", text: $city)
                .textContentType(.addressCity)
                .textFieldStyle(.roundedBorder)

            VStack(alignment: .leading, spacing: 8) {
                Toggle("قرأت وأوافق على شروط السعد والخصوصية", isOn: $agreedToTerms)
                    .font(.subheadline.weight(.semibold))

                HStack(spacing: 14) {
                    Link("شروط الاستخدام", destination: URL(string: "https://alsaad.app/terms")!)
                    Link("سياسة الخصوصية", destination: URL(string: "https://alsaad.app/privacy")!)
                }
                .font(.caption.weight(.bold))
                .foregroundStyle(AlSaadBrand.emerald)
            }
            .padding(12)
            .background(AlSaadBrand.ivory, in: RoundedRectangle(cornerRadius: 13, style: .continuous))

            HStack(spacing: 10) {
                Button("رجوع") {
                    localMessage = ""
                    withAnimation(reduceMotion ? nil : .easeInOut(duration: 0.18)) {
                        step = .account
                    }
                }
                .buttonStyle(.bordered)
                .tint(AlSaadBrand.emerald)
                .disabled(session.busy)

                Button {
                    submit()
                } label: {
                    HStack(spacing: 9) {
                        if session.busy { ProgressView().tint(.white) }
                        Text(session.busy ? "جارٍ إنشاء الحساب…" : "إنشاء حساب السعد")
                    }
                    .frame(maxWidth: .infinity)
                }
                .buttonStyle(AlSaadPrimaryButtonStyle())
                .disabled(session.busy || !agreedToTerms)
            }

            messageView
        }
        .alSaadCard()
    }

    @ViewBuilder
    private var messageView: some View {
        if !localMessage.isEmpty || !session.message.isEmpty {
            Text(localMessage.isEmpty ? session.message : localMessage)
                .font(.footnote)
                .foregroundStyle(AlSaadBrand.danger)
                .frame(maxWidth: .infinity, alignment: .leading)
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
                Text("\(phoneCountry.flag) \(phoneCountry.dialCode)")
                    .font(.body.monospacedDigit().bold())
                    .foregroundStyle(AlSaadBrand.emeraldDeep)
                    .padding(.horizontal, 10)
                    .frame(minHeight: 44)
                    .background(AlSaadBrand.ivory, in: RoundedRectangle(cornerRadius: 9, style: .continuous))

                TextField("رقم الهاتف", text: $phoneLocal)
                    .keyboardType(.phonePad)
                    .textContentType(.telephoneNumber)
                    .textFieldStyle(.roundedBorder)
                    .environment(\.layoutDirection, .leftToRight)
            }

            Text("اختر الدولة مرة واحدة؛ سنستخدمها أيضاً في تخصيص حسابك.")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
    }

    private func continueToProfile() {
        guard validateAccount() else { return }
        if contactMode == .phone {
            profileCountry = phoneCountry
        }
        localMessage = ""
        withAnimation(reduceMotion ? nil : .easeInOut(duration: 0.18)) {
            step = .profile
        }
    }

    private func validateAccount() -> Bool {
        localMessage = ""
        session.message = ""

        let cleanedName = fullName.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanedUsername = username.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanedEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)

        guard cleanedName.count >= 2 else {
            localMessage = "اكتب الاسم الكامل."
            return false
        }
        guard cleanedUsername.count >= 3 else {
            localMessage = "اسم المستخدم يجب أن يكون 3 أحرف على الأقل."
            return false
        }
        guard password.count >= 10 else {
            localMessage = "كلمة المرور يجب أن تكون 10 أحرف على الأقل."
            return false
        }
        guard password == confirmation else {
            localMessage = "كلمتا المرور غير متطابقتين."
            return false
        }

        if contactMode == .phone {
            guard PhoneCountry.isValidE164(normalizedPhone) else {
                localMessage = "تأكد من رقم الهاتف بعد اختيار الدولة."
                return false
            }
        }
        if contactMode == .email || !cleanedEmail.isEmpty {
            guard cleanedEmail.contains("@") else {
                localMessage = "اكتب بريدًا إلكترونيًا صالحًا."
                return false
            }
        }

        return true
    }

    private func submit() {
        guard validateAccount() else {
            step = .account
            return
        }
        guard agreedToTerms else {
            localMessage = "اقرأ شروط الاستخدام وسياسة الخصوصية ووافق عليهما لإكمال إنشاء الحساب."
            return
        }

        let cleanedName = fullName.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanedUsername = username.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanedEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)

        let registrationEmail = cleanedEmail.isEmpty ? nil : cleanedEmail
        let registrationPhone = contactMode == .phone ? normalizedPhone : nil

        let request = AccountRegistrationRequest(
            email: registrationEmail,
            phone: registrationPhone,
            username: cleanedUsername,
            password: password,
            fullName: cleanedName,
            gender: gender.rawValue,
            birthDate: Self.dateFormatter.string(from: birthDate),
            countryCode: profileCountry.iso2,
            city: city.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                ? nil
                : city.trimmingCharacters(in: .whitespacesAndNewlines)
        )

        Task {
            await session.register(request)
            if case .signedIn = session.state {
                dismiss()
            } else if !session.message.isEmpty {
                step = .account
            }
        }
    }

    private static let dateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.calendar = Calendar(identifier: .gregorian)
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = TimeZone(secondsFromGMT: 0)
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter
    }()
}
