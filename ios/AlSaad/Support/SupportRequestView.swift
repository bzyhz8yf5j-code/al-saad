import SwiftUI

@MainActor
struct SupportRequestView: View {
    @Environment(\.colorScheme) private var colorScheme
    @StateObject private var store = SupportRequestStore()

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            ScrollView {
                VStack(spacing: 16) {
                    supportHero
                    safetyNote
                    requestForm
                    statusMessage
                    requestHistory
                }
                .padding(.horizontal, 18)
                .padding(.top, 14)
                .padding(.bottom, 34)
            }
            .refreshable { await store.load() }
        }
        .navigationTitle("الدعم")
        .navigationBarTitleDisplayMode(.inline)
        .task { await store.load() }
    }

    private var supportHero: some View {
        HStack(alignment: .center, spacing: 15) {
            VStack(alignment: .leading, spacing: 6) {
                Text("دعم السعد")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                Text("احچي لنا عن المشكلة نفسها")
                    .font(.title2.bold())
                    .foregroundStyle(.white)
                Text("أرسل طلباً خاصاً وتابع حالته من نفس المكان بدون معرفات أو تفاصيل تقنية مربكة.")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.74))
                    .lineSpacing(3)
            }
            Spacer(minLength: 8)
            Image(systemName: "lifepreserver.fill")
                .font(.title2.weight(.semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 56, height: 56)
                .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                .overlay {
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .stroke(AlSaadBrand.gold.opacity(0.22), lineWidth: 1)
                }
        }
        .alSaadHero()
    }

    private var safetyNote: some View {
        HStack(alignment: .top, spacing: 11) {
            Image(systemName: "lock.shield.fill")
                .foregroundStyle(AlSaadBrand.gold)
                .font(.headline)
            VStack(alignment: .leading, spacing: 4) {
                Text("معلومة أمان")
                    .font(.subheadline.weight(.bold))
                    .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                Text("لا ترسل كلمة المرور أو رمز التحقق أو أي معلومة سرية. فريق السعد ما يحتاجها حتى يحل المشكلة.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineSpacing(3)
            }
            Spacer(minLength: 0)
        }
        .alSaadCard()
    }

    private var requestForm: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Text("طلب دعم جديد")
                        .font(.headline)
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                    Text("اختار النوع واكتب شنو صار باختصار")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Image(systemName: store.draft.topic.icon)
                    .font(.headline.weight(.semibold))
                    .foregroundStyle(AlSaadBrand.gold)
                    .frame(width: 42, height: 42)
                    .background(AlSaadBrand.emeraldDeep, in: RoundedRectangle(cornerRadius: 13, style: .continuous))
            }

            Divider().overlay(AlSaadBrand.gold.opacity(0.12))

            VStack(alignment: .leading, spacing: 6) {
                Text("نوع المشكلة")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                Picker("نوع المشكلة", selection: $store.draft.topic) {
                    ForEach(SupportRequestTopic.allCases) { topic in
                        Label(topic.title, systemImage: topic.icon).tag(topic)
                    }
                }
                .pickerStyle(.menu)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.horizontal, 12)
                .padding(.vertical, 7)
                .background(
                    colorScheme == .dark ? AlSaadBrand.nightRaised : AlSaadBrand.ivory.opacity(0.72),
                    in: RoundedRectangle(cornerRadius: 14, style: .continuous)
                )
            }

            VStack(alignment: .leading, spacing: 6) {
                Text("عنوان مختصر")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.secondary)
                TextField("مثلاً: الرسائل لا تصل", text: $store.draft.subject)
                    .textFieldStyle(.roundedBorder)
                    .textInputAutocapitalization(.sentences)
            }

            VStack(alignment: .leading, spacing: 7) {
                HStack {
                    Text("شنو صار؟")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(.secondary)
                    Spacer()
                    Text("\(store.draft.details.count)/1000")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }

                TextEditor(text: $store.draft.details)
                    .frame(minHeight: 132)
                    .padding(8)
                    .scrollContentBackground(.hidden)
                    .background(
                        colorScheme == .dark ? AlSaadBrand.nightRaised : .white,
                        in: RoundedRectangle(cornerRadius: 14, style: .continuous)
                    )
                    .overlay {
                        RoundedRectangle(cornerRadius: 14, style: .continuous)
                            .stroke(AlSaadBrand.gold.opacity(0.14), lineWidth: 1)
                    }
                    .onChange(of: store.draft.details) { _, newValue in
                        if newValue.count > 1000 {
                            store.draft.details = String(newValue.prefix(1000))
                        }
                    }
            }

            Button {
                Task { _ = await store.submit() }
            } label: {
                HStack {
                    if store.submitting { ProgressView().tint(.white) }
                    Image(systemName: "paperplane.fill")
                    Text(store.submitting ? "جارٍ الإرسال…" : "إرسال طلب الدعم")
                        .fontWeight(.semibold)
                }
            }
            .buttonStyle(AlSaadPrimaryButtonStyle())
            .disabled(store.submitting)

            Text("الطلب يبقى خاصاً بينك وبين فريق الإشراف.")
                .font(.caption)
                .foregroundStyle(.secondary)
        }
        .alSaadCard()
    }

    @ViewBuilder
    private var statusMessage: some View {
        if !store.message.isEmpty {
            HStack(alignment: .top, spacing: 10) {
                Image(systemName: "checkmark.circle.fill")
                    .foregroundStyle(AlSaadBrand.emerald)
                Text(store.message)
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 0)
            }
            .alSaadCard()
        }
    }

    private var requestHistory: some View {
        VStack(alignment: .leading, spacing: 13) {
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Text("طلباتك الأخيرة")
                        .font(.headline)
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                    Text(store.requests.isEmpty ? "ما عندك طلبات دعم حالياً" : "تابع الحالة ورد فريق الدعم من هنا")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                if store.loading {
                    ProgressView()
                } else {
                    Text("\(store.requests.count)")
                        .font(.caption.weight(.bold))
                        .foregroundStyle(AlSaadBrand.gold)
                        .frame(width: 32, height: 32)
                        .background(AlSaadBrand.gold.opacity(0.09), in: Circle())
                }
            }

            if !store.requests.isEmpty {
                Divider().overlay(AlSaadBrand.gold.opacity(0.12))
                ForEach(store.requests.prefix(6)) { request in
                    SupportRequestHistoryRow(request: request)
                    if request.id != store.requests.prefix(6).last?.id {
                        Divider().overlay(AlSaadBrand.gold.opacity(0.08))
                    }
                }
            }
        }
        .alSaadCard()
    }
}

private struct SupportRequestHistoryRow: View {
    @Environment(\.colorScheme) private var colorScheme
    let request: SupportRequestRecord

    var body: some View {
        VStack(alignment: .leading, spacing: 9) {
            HStack(alignment: .top, spacing: 10) {
                Image(systemName: request.topic.icon)
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                    .frame(width: 32, height: 32)
                    .background(AlSaadBrand.gold.opacity(0.08), in: RoundedRectangle(cornerRadius: 10, style: .continuous))

                VStack(alignment: .leading, spacing: 3) {
                    Text(request.topic.title)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                    Text(request.subject)
                        .font(.subheadline.weight(.bold))
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                }

                Spacer(minLength: 8)
                Text(request.status.title)
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(request.status == .submitted ? AlSaadBrand.gold : AlSaadBrand.emerald)
                    .padding(.horizontal, 8)
                    .padding(.vertical, 5)
                    .background(
                        (request.status == .submitted ? AlSaadBrand.gold : AlSaadBrand.emerald).opacity(0.08),
                        in: Capsule()
                    )
            }

            Text(request.details)
                .font(.caption)
                .foregroundStyle(.secondary)
                .lineLimit(4)
                .lineSpacing(3)

            if let response = request.response, !response.isEmpty {
                HStack(alignment: .top, spacing: 8) {
                    Image(systemName: "bubble.left.fill")
                        .font(.caption)
                        .foregroundStyle(AlSaadBrand.emerald)
                    Text("رد الدعم: \(response)")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.emeraldDeep)
                        .fixedSize(horizontal: false, vertical: true)
                }
                .padding(10)
                .background(AlSaadBrand.emerald.opacity(0.07), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            }
        }
        .padding(.vertical, 3)
    }
}
