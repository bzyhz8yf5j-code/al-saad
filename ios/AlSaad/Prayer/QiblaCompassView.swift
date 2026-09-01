import SwiftUI

struct QiblaCompassView: View {
    @StateObject private var store = QiblaCompassStore()

    private var offset: Double? {
        store.relativeDirection.map(QiblaDirection.shortestOffset)
    }

    private var aligned: Bool {
        guard let offset else { return false }
        return abs(offset) <= 5
    }

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            ScrollView {
                VStack(spacing: 20) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("قبلة السعد")
                            .font(.caption.bold())
                            .foregroundStyle(AlSaadBrand.gold)
                        Text("اتجاه الكعبة من موقعك")
                            .font(.title2.bold())
                            .foregroundStyle(.white)
                        Text("الحساب يتم على جهازك من موقع iPhone والبوصلة، بدون إرسال موقعك إلى خدمة اتجاه خارجية.")
                            .font(.subheadline)
                            .foregroundStyle(.white.opacity(0.76))
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .alSaadHero()

                    compass
                        .alSaadCard()

                    VStack(alignment: .leading, spacing: 10) {
                        Label(
                            aligned ? "أنت باتجاه القبلة تقريبًا" : guidanceText,
                            systemImage: aligned ? "checkmark.seal.fill" : "location.north.line.fill"
                        )
                        .font(.headline)
                        .foregroundStyle(aligned ? AlSaadBrand.emerald : AlSaadBrand.ink)

                        if let accuracy = store.headingAccuracy {
                            Text(accuracy <= 15
                                 ? "دقة البوصلة جيدة."
                                 : "دقة البوصلة منخفضة؛ حرّك الهاتف على شكل رقم 8 وبعيدًا عن المعادن.")
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                        }

                        if !store.message.isEmpty {
                            Text(store.message)
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                        }

                        Button {
                            store.refresh()
                        } label: {
                            Label(store.locating ? "جارٍ التحديث…" : "تحديث الاتجاه", systemImage: "arrow.clockwise")
                        }
                        .buttonStyle(AlSaadPrimaryButtonStyle())
                        .disabled(store.locating)
                    }
                    .alSaadCard()
                }
                .padding(20)
            }
        }
        .navigationTitle("قبلة السعد")
        .navigationBarTitleDisplayMode(.inline)
        .onAppear { store.start() }
        .onDisappear { store.stop() }
    }

    private var compass: some View {
        VStack(spacing: 18) {
            ZStack {
                Circle()
                    .fill(AlSaadBrand.ivory.opacity(0.72))
                    .frame(width: 270, height: 270)

                Circle()
                    .stroke(AlSaadBrand.emeraldDeep.opacity(0.18), lineWidth: 2)
                    .frame(width: 250, height: 250)

                ForEach(0..<12, id: \.self) { index in
                    Capsule()
                        .fill(index == 0 ? AlSaadBrand.gold : AlSaadBrand.emeraldDeep.opacity(0.25))
                        .frame(width: index % 3 == 0 ? 4 : 2, height: index % 3 == 0 ? 18 : 10)
                        .offset(y: -112)
                        .rotationEffect(.degrees(Double(index) * 30))
                }

                Text("N")
                    .font(.caption.bold())
                    .foregroundStyle(.secondary)
                    .offset(y: -85)

                VStack(spacing: 6) {
                    Image(systemName: "location.north.fill")
                        .font(.system(size: 86, weight: .semibold))
                        .foregroundStyle(aligned ? AlSaadBrand.gold : AlSaadBrand.emerald)
                        .rotationEffect(.degrees(store.relativeDirection ?? 0))
                        .animation(.easeOut(duration: 0.22), value: store.relativeDirection)
                    Text("الكعبة")
                        .font(.caption.bold())
                        .foregroundStyle(AlSaadBrand.ink)
                }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(accessibilityCompassLabel)

            HStack(spacing: 12) {
                metric(title: "زاوية القبلة", value: store.qiblaBearing.map { "\(Int($0.rounded()))°" } ?? "—")
                metric(title: "اتجاه الهاتف", value: store.deviceHeading.map { "\(Int($0.rounded()))°" } ?? "—")
            }
        }
    }

    private var guidanceText: String {
        guard let offset else { return "اسمح بالموقع وانتظر استقرار البوصلة" }
        if offset > 0 { return "لف الهاتف يمينًا نحو القبلة" }
        return "لف الهاتف يسارًا نحو القبلة"
    }

    private var accessibilityCompassLabel: String {
        guard let offset else { return "اتجاه القبلة لم يحدد بعد" }
        if abs(offset) <= 5 { return "اتجاه القبلة أمامك تقريبًا" }
        let direction = offset > 0 ? "يمينًا" : "يسارًا"
        return "لف الهاتف \(direction) بمقدار \(Int(abs(offset).rounded())) درجة"
    }

    private func metric(title: String, value: String) -> some View {
        VStack(spacing: 4) {
            Text(value)
                .font(.title3.monospacedDigit().bold())
                .foregroundStyle(AlSaadBrand.emeraldDeep)
            Text(title)
                .font(.caption)
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .padding(12)
        .background(AlSaadBrand.ivory.opacity(0.64), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
    }
}
