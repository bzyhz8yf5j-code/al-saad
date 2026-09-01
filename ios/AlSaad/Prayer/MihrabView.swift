import SwiftUI

struct MihrabView: View {
    @EnvironmentObject private var store: PrayerStore

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 18) {
                    nextPrayerCard
                    qiblaCard
                    notificationCard
                    todaySchedule

                    if !store.message.isEmpty {
                        Text(store.message)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .padding(.horizontal, 4)
                    }
                }
                .padding(20)
            }
            .navigationTitle("محراب السعد")
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button {
                        Task { await store.refresh() }
                    } label: {
                        if store.loading {
                            ProgressView()
                        } else {
                            Image(systemName: "arrow.clockwise")
                        }
                    }
                    .disabled(store.loading)
                }

                ToolbarItem(placement: .topBarTrailing) {
                    NavigationLink {
                        PrayerSettingsEditorView()
                    } label: {
                        Image(systemName: "gearshape.fill")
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

    private var nextPrayerCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("الصلاة القادمة")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.75))
                Spacer()
                Text(store.schedule?.offlineCacheUntil ?? "—")
                    .font(.caption2)
                    .foregroundStyle(.white.opacity(0.65))
            }

            Text(store.schedule?.nextPrayer?.prayer.arabicName ?? "—")
                .font(.title.bold())
                .foregroundStyle(Color(red: 0.95, green: 0.85, blue: 0.65))

            Text(store.schedule?.nextPrayer?.local ?? "—")
                .font(.system(size: 38, weight: .bold, design: .rounded))
                .foregroundStyle(.white)

            TimelineView(.periodic(from: .now, by: 1)) { context in
                VStack(alignment: .leading, spacing: 3) {
                    Text("الوقت المتبقي")
                        .font(.caption)
                        .foregroundStyle(.white.opacity(0.7))
                    Text(countdown(now: context.date))
                        .font(.title3.monospacedDigit().bold())
                        .foregroundStyle(.white)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(22)
        .background(
            LinearGradient(
                colors: [Color(red: 0.03, green: 0.18, blue: 0.15), Color(red: 0.06, green: 0.36, blue: 0.30)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            ),
            in: RoundedRectangle(cornerRadius: 24, style: .continuous)
        )
    }

    private var qiblaCard: some View {
        NavigationLink {
            QiblaCompassView()
        } label: {
            HStack(spacing: 14) {
                Image(systemName: "location.north.circle.fill")
                    .font(.system(size: 34, weight: .semibold))
                    .foregroundStyle(AlSaadBrand.gold)
                    .frame(width: 54, height: 54)
                    .background(AlSaadBrand.emeraldDeep, in: RoundedRectangle(cornerRadius: 17, style: .continuous))

                VStack(alignment: .leading, spacing: 5) {
                    Text("قبلة السعد")
                        .font(.headline)
                        .foregroundStyle(AlSaadBrand.ink)
                    Text("بوصلة واتجاه الكعبة من موقعك على الجهاز")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Image(systemName: "chevron.left")
                    .font(.caption.bold())
                    .foregroundStyle(.secondary)
            }
            .padding(18)
            .background(.background, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
        }
        .buttonStyle(.plain)
        .accessibilityHint("يفتح بوصلة القبلة")
    }

    private var notificationCard: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Image(systemName: "bell.badge.fill")
                    .foregroundStyle(.tint)
                Text("منبّه الصلاة المحلي")
                    .font(.headline)
                Spacer()
                Text(store.notificationStatusText)
                    .font(.caption.bold())
                    .foregroundStyle(.secondary)
            }

            Text("يجدول iPhone التنبيهات بنفسه، لذلك تستمر بعد إغلاق التطبيق وبدون إنترنت للمواقيت التي تم تنزيلها.")
                .font(.subheadline)
                .foregroundStyle(.secondary)

            HStack {
                Button("تفعيل التنبيهات") {
                    Task { await store.enableLocalNotifications() }
                }
                .buttonStyle(.borderedProminent)

                Button("حذف المعلقة") {
                    Task { await store.clearLocalNotifications() }
                }
                .buttonStyle(.bordered)
            }
        }
        .padding(18)
        .background(.background, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
    }

    @ViewBuilder
    private var todaySchedule: some View {
        if let day = store.schedule?.days.first {
            VStack(alignment: .leading, spacing: 14) {
                HStack {
                    Text("مواقيت اليوم")
                        .font(.headline)
                    Spacer()
                    Text(day.date)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }

                ForEach([PrayerName.fajr, .sunrise, .dhuhr, .asr, .maghrib, .isha], id: \.self) { prayer in
                    HStack {
                        Text(prayer.arabicName)
                        Spacer()
                        Text(day.times[prayer]?.local ?? "—")
                            .font(.body.monospacedDigit().bold())
                    }
                    .padding(.vertical, 4)
                }

                Text("\(day.calculationVersion) · \(day.timezone)")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
            .padding(18)
            .background(.background, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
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
