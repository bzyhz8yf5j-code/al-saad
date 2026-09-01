import SwiftUI

struct MihrabView: View {
    @EnvironmentObject private var store: PrayerStore
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        NavigationStack {
            ZStack {
                AlSaadScreenBackground()

                ScrollView {
                    VStack(spacing: 18) {
                        introCard
                        nextPrayerCard
                        qiblaCard
                        notificationCard
                        todaySchedule

                        if !store.message.isEmpty {
                            Text(store.message)
                                .font(.footnote.weight(.semibold))
                                .foregroundStyle(.secondary)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(.horizontal, 4)
                        }
                    }
                    .padding(.horizontal, 18)
                    .padding(.top, 14)
                    .padding(.bottom, 34)
                }
            }
            .navigationTitle("محراب السعد")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button {
                        Task { await store.refresh() }
                    } label: {
                        Group {
                            if store.loading {
                                ProgressView()
                                    .tint(AlSaadBrand.gold)
                            } else {
                                Image(systemName: "arrow.clockwise")
                                    .font(.subheadline.weight(.bold))
                                    .foregroundStyle(AlSaadBrand.emerald)
                            }
                        }
                        .frame(width: 36, height: 36)
                        .background(.thinMaterial, in: Circle())
                    }
                    .disabled(store.loading)
                    .accessibilityLabel("تحديث المواقيت")
                }

                ToolbarItem(placement: .topBarTrailing) {
                    NavigationLink {
                        PrayerSettingsEditorView()
                    } label: {
                        Image(systemName: "gearshape.fill")
                            .font(.subheadline.weight(.bold))
                            .foregroundStyle(AlSaadBrand.emerald)
                            .frame(width: 36, height: 36)
                            .background(.thinMaterial, in: Circle())
                    }
                    .accessibilityLabel("إعدادات الصلاة")
                }
            }
            .task {
                if store.schedule == nil {
                    await store.load()
                }
            }
        }
    }

    private var introCard: some View {
        HStack(alignment: .center, spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                Text("محراب السعد")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                Text("صلاتك أقرب، بهدوء")
                    .font(.title3.bold())
                    .foregroundStyle(.white)
                Text("المواقيت والقبلة والتنبيهات في مساحة واحدة خفيفة.")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.74))
                    .lineSpacing(3)
            }

            Spacer(minLength: 10)

            Image(systemName: "moon.stars.fill")
                .font(.title2.weight(.semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 54, height: 54)
                .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                .overlay {
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .stroke(AlSaadBrand.gold.opacity(0.24), lineWidth: 1)
                }
        }
        .alSaadHero()
    }

    private var nextPrayerCard: some View {
        VStack(alignment: .leading, spacing: 13) {
            HStack {
                Label("الصلاة القادمة", systemImage: "clock.fill")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(.white.opacity(0.78))
                Spacer()
                Text(store.schedule?.offlineCacheUntil ?? "—")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(.white.opacity(0.6))
            }

            HStack(alignment: .firstTextBaseline) {
                Text(store.schedule?.nextPrayer?.prayer.arabicName ?? "—")
                    .font(.title.bold())
                    .foregroundStyle(AlSaadBrand.gold)
                Spacer()
                Text(store.schedule?.nextPrayer?.local ?? "—")
                    .font(.system(size: 38, weight: .bold, design: .rounded))
                    .monospacedDigit()
                    .foregroundStyle(.white)
            }

            Divider()
                .overlay(.white.opacity(0.12))

            TimelineView(.periodic(from: .now, by: 1)) { context in
                HStack {
                    VStack(alignment: .leading, spacing: 3) {
                        Text("الوقت المتبقي")
                            .font(.caption)
                            .foregroundStyle(.white.opacity(0.68))
                        Text(countdown(now: context.date))
                            .font(.title3.monospacedDigit().bold())
                            .foregroundStyle(.white)
                    }

                    Spacer()

                    Image(systemName: "hourglass")
                        .font(.title3.weight(.semibold))
                        .foregroundStyle(AlSaadBrand.gold)
                        .frame(width: 44, height: 44)
                        .background(.white.opacity(0.07), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
            }
        }
        .padding(22)
        .background(
            LinearGradient(
                colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep, AlSaadBrand.ink],
                startPoint: .topTrailing,
                endPoint: .bottomLeading
            ),
            in: RoundedRectangle(cornerRadius: 26, style: .continuous)
        )
        .overlay {
            RoundedRectangle(cornerRadius: 26, style: .continuous)
                .stroke(AlSaadBrand.gold.opacity(0.32), lineWidth: 1)
        }
        .shadow(color: Color.black.opacity(colorScheme == .dark ? 0.24 : 0.12), radius: 20, y: 10)
    }

    private var qiblaCard: some View {
        NavigationLink {
            QiblaCompassView()
        } label: {
            HStack(spacing: 14) {
                Image(systemName: "location.north.circle.fill")
                    .font(.system(size: 32, weight: .semibold))
                    .foregroundStyle(AlSaadBrand.gold)
                    .frame(width: 56, height: 56)
                    .background(
                        LinearGradient(
                            colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        in: RoundedRectangle(cornerRadius: 18, style: .continuous)
                    )
                    .overlay {
                        RoundedRectangle(cornerRadius: 18, style: .continuous)
                            .stroke(AlSaadBrand.gold.opacity(0.28), lineWidth: 1)
                    }

                VStack(alignment: .leading, spacing: 5) {
                    Text("قبلة السعد")
                        .font(.headline)
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                    Text("بوصلة واتجاه الكعبة من موقعك على الجهاز")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }

                Spacer(minLength: 8)

                Image(systemName: "chevron.left")
                    .font(.caption.bold())
                    .foregroundStyle(AlSaadBrand.gold)
            }
            .alSaadCard()
        }
        .buttonStyle(.plain)
        .accessibilityHint("يفتح بوصلة القبلة")
    }

    private var notificationCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 10) {
                Image(systemName: "bell.badge.fill")
                    .foregroundStyle(AlSaadBrand.gold)
                    .frame(width: 42, height: 42)
                    .background(AlSaadBrand.emeraldDeep, in: RoundedRectangle(cornerRadius: 14, style: .continuous))

                VStack(alignment: .leading, spacing: 3) {
                    Text("منبّه الصلاة المحلي")
                        .font(.headline)
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                    Text(store.notificationStatusText)
                        .font(.caption.weight(.bold))
                        .foregroundStyle(AlSaadBrand.emerald)
                }
                Spacer()
            }

            Text("يجدول iPhone التنبيهات بنفسه، لذلك تستمر بعد إغلاق التطبيق وبدون إنترنت للمواقيت التي تم تنزيلها.")
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .lineSpacing(3)

            VStack(spacing: 10) {
                Button("تفعيل التنبيهات") {
                    Task { await store.enableLocalNotifications() }
                }
                .buttonStyle(AlSaadPrimaryButtonStyle())

                Button("حذف المعلقة") {
                    Task { await store.clearLocalNotifications() }
                }
                .buttonStyle(AlSaadSecondaryButtonStyle())
            }
        }
        .alSaadCard()
    }

    @ViewBuilder
    private var todaySchedule: some View {
        if let day = store.schedule?.days.first {
            VStack(alignment: .leading, spacing: 14) {
                HStack {
                    VStack(alignment: .leading, spacing: 3) {
                        Text("مواقيت اليوم")
                            .font(.headline)
                            .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                        Text(day.date)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                    Image(systemName: "calendar")
                        .foregroundStyle(AlSaadBrand.gold)
                }

                ForEach([PrayerName.fajr, .sunrise, .dhuhr, .asr, .maghrib, .isha], id: \.self) { prayer in
                    HStack(spacing: 12) {
                        Circle()
                            .fill(AlSaadBrand.gold.opacity(0.72))
                            .frame(width: 6, height: 6)
                        Text(prayer.arabicName)
                            .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                        Spacer()
                        Text(day.times[prayer]?.local ?? "—")
                            .font(.body.monospacedDigit().bold())
                            .foregroundStyle(AlSaadBrand.emerald)
                    }
                    .padding(.vertical, 5)
                }

                Divider()

                Text("\(day.calculationVersion) · \(day.timezone)")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            .alSaadCard()
        }
    }

    private func countdown(now: Date) -> String {
        guard let target = store.schedule?.nextPrayer?.moment else { return "—" }
        let total = max(0, Int(target.timeIntervalSince(now)))
        let hours = total / 3600
        let minutes = (total % 3600) / 60
        let seconds = total % 60
        return String(format: "%02d:%02d:%02d", hours, minutes, seconds)
    }
}
