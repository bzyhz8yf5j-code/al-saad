import SwiftUI

struct RegisterView: View {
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

    @State private var contactMode: ContactMode = .phone
    @State private var phoneCountry: PhoneCountry = .iraq
    @State private var phoneLocal = ""
    @State private var email = ""
    @State private var username = ""
    @State private var fullName = ""
    @State private var gender: GenderChoice = .male
    @State private var birthDate = Calendar.current.date(byAdding: .year, value: -18, to: Date()) ?? Date()
    @State private var city = ""
    @State private var password = ""
    @State private var confirmation = ""
    @State private var localMessage = ""

    private var normalizedPhone: String {
        phoneCountry.e164(localNumber: phoneLocal)
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 18) {
                VStack(spacing: 8) {
                    AlSaadApprovedLogo(width: 122)
                    Text("ابدأ بالسعد")
                        .font(.title2.bold())
                        .foregroundStyle(AlSaadBrand.ink)
                    Text("اختر الهاتف أو البريد، ثم أكمل البيانات الأساسية.")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                }

                VStack(spacing: 14) {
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
                    } else {
                        TextField("البريد الإلكتروني", text: $email)
                            .textContentType(.emailAddress)
                            .keyboardType(.emailAddress)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .textFieldStyle(.roundedBorder)
                    }

                    Picker("الجنس", selection: $gender) {
                        ForEach(GenderChoice.allCases) { value in
                            Text(value.label).tag(value)
                        }
                    }
                    .pickerStyle(.segmented)

                    DatePicker("تاريخ الميلاد", selection: $birthDate, in: ...Date(), displayedComponents: .date)
                        .datePickerStyle(.compact)

                    TextField("المدينة — اختياري", text: $city)
                        .textContentType(.addressCity)
                        .textFieldStyle(.roundedBorder)

                    SecureField("كلمة المرور — 10 أحرف على الأقل", text: $password)
                        .textContentType(.newPassword)
                        .textFieldStyle(.roundedBorder)

                    SecureField("تأكيد كلمة المرور", text: $confirmation)
                        .textContentType(.newPassword)
                        .textFieldStyle(.roundedBorder)

                    if !localMessage.isEmpty || !session.message.isEmpty {
                        Text(localMessage.isEmpty ? session.message : localMessage)
                            .font(.footnote)
                            .foregroundStyle(AlSaadBrand.danger)
                            .frame(maxWidth: .infinity, alignment: .leading)
                    }

                    Button {
                        submit()
                    } label: {
                        HStack(spacing: 9) {
                            if session.busy { ProgressView().tint(.white) }
                            Text(session.busy ? "جارٍ إنشاء الحساب…" : "إنشاء حساب السعد")
                        }
                    }
                    .buttonStyle(AlSaadPrimaryButtonStyle())
                    .disabled(session.busy)
                }
                .alSaadCard()
            }
            .padding(20)
        }
        .background(AlSaadBrand.ivory.opacity(0.42))
        .navigationTitle("حساب جديد")
        .navigationBarTitleDisplayMode(.inline)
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

            Text("العراق محدد افتراضيًا. يكفي اختيار العلم ليتغير مفتاح الدولة تلقائيًا.")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
    }

    private func submit() {
        localMessage = ""
        session.message = ""

        let cleanedName = fullName.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanedUsername = username.trimmingCharacters(in: .whitespacesAndNewlines)
        let cleanedEmail = email.trimmingCharacters(in: .whitespacesAndNewlines)

        guard cleanedName.count >= 2 else {
            localMessage = "اكتب الاسم الكامل."
            return
        }
        guard cleanedUsername.count >= 3 else {
            localMessage = "اسم المستخدم يجب أن يكون 3 أحرف على الأقل."
            return
        }
        guard password.count >= 10 else {
            localMessage = "كلمة المرور يجب أن تكون 10 أحرف على الأقل."
            return
        }
        guard password == confirmation else {
            localMessage = "كلمتا المرور غير متطابقتين."
            return
        }

        let registrationEmail: String?
        let registrationPhone: String?
        if contactMode == .phone {
            guard PhoneCountry.isValidE164(normalizedPhone) else {
                localMessage = "تأكد من رقم الهاتف بعد اختيار الدولة."
                return
            }
            registrationEmail = nil
            registrationPhone = normalizedPhone
        } else {
            guard cleanedEmail.contains("@") else {
                localMessage = "اكتب بريدًا إلكترونيًا صالحًا."
                return
            }
            registrationEmail = cleanedEmail
            registrationPhone = nil
        }

        let request = AccountRegistrationRequest(
            email: registrationEmail,
            phone: registrationPhone,
            username: cleanedUsername,
            password: password,
            fullName: cleanedName,
            gender: gender.rawValue,
            birthDate: Self.dateFormatter.string(from: birthDate),
            countryCode: phoneCountry.iso2,
            city: city.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                ? nil
                : city.trimmingCharacters(in: .whitespacesAndNewlines)
        )

        Task {
            await session.register(request)
            if case .signedIn = session.state { dismiss() }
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
