import SwiftUI

struct SaadImpactView: View {
    private enum Tab: String, CaseIterable, Identifiable {
        case card = "البطاقة"
        case achievements = "الإنجازات"
        case report = "التقرير"

        var id: String { rawValue }
    }

    @StateObject private var store = SaadImpactStore()
    @State private var tab: Tab = .card

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            if store.loading && store.payload == nil {
                ProgressView("جارٍ تجهيز رحلة الأثر…")
                    .tint(AlSaadBrand.gold)
            } else if let payload = store.payload {
                ScrollView {
                    VStack(spacing: 16) {
                        hero(payload)

                        Picker("رحلة الأثر", selection: $tab) {
                            ForEach(Tab.allCases) { item in
                                Text(item.rawValue).tag(item)
                            }
                        }
                        .pickerStyle(.segmented)

                        switch tab {
                        case .card:
                            cardTab(payload)
                        case .achievements:
                            achievementsTab(payload)
                        case .report:
                            reportTab(payload)
                        }

                        if !store.message.isEmpty {
                            Text(store.message)
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                        }
                    }
                    .padding(16)
                    .padding(.bottom, 24)
                }
                .refreshable { await store.load() }
            } else {
                ContentUnavailableView {
                    Label("تعذّر تحميل رحلة الأثر", systemImage: "chart.bar.fill")
                } description: {
                    Text(store.message.isEmpty ? "أعد المحاولة بعد لحظات." : store.message)
                } actions: {
                    Button("إعادة المحاولة") { Task { await store.load() } }
                }
            }
        }
        .navigationTitle("رحلة الأثر")
        .navigationBarTitleDisplayMode(.inline)
        .task {
            if store.payload == nil { await store.load() }
        }
    }

    private func hero(_ payload: SaadImpactPayload) -> some View {
        HStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 5) {
                Text("منصة السعد")
                    .font(.caption.bold())
                    .foregroundStyle(AlSaadBrand.gold)
                Text(payload.identity.displayName)
                    .font(.title2.bold())
                    .foregroundStyle(.white)
                Text("المستوى \(payload.card.level) • \(payload.card.totalPoints) نقطة أثر")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.72))
            }
            Spacer()
            Image(systemName: "sparkles")
                .font(.title2.bold())
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 54, height: 54)
                .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 17, style: .continuous))
        }
        .alSaadHero()
    }

    private func cardTab(_ payload: SaadImpactPayload) -> some View {
        VStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 18) {
                HStack {
                    VStack(alignment: .leading, spacing: 3) {
                        Text("بطاقة السعد")
                            .font(.caption.bold())
                            .foregroundStyle(AlSaadBrand.gold)
                        Text(payload.identity.displayName)
                            .font(.title2.bold())
                            .foregroundStyle(.white)
                    }
                    Spacer()
                    Image(systemName: "person.text.rectangle.fill")
                        .font(.title2)
                        .foregroundStyle(AlSaadBrand.gold)
                }

                HStack(alignment: .lastTextBaseline) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("المستوى")
                            .font(.caption)
                            .foregroundStyle(.white.opacity(0.64))
                        Text("\(payload.card.level)")
                            .font(.system(size: 46, weight: .bold, design: .rounded))
                            .foregroundStyle(.white)
                    }
                    Spacer()
                    VStack(alignment: .trailing, spacing: 2) {
                        Text("الإطار")
                            .font(.caption)
                            .foregroundStyle(.white.opacity(0.64))
                        Text(frameName(payload.card.frame))
                            .font(.headline)
                            .foregroundStyle(AlSaadBrand.gold)
                    }
                }

                ProgressView(value: Double(payload.card.levelProgress), total: 100)
                    .tint(AlSaadBrand.gold)

                HStack {
                    Text("\(payload.card.totalPoints) نقطة أثر")
                    Spacer()
                    Text(payload.identity.publicId)
                }
                .font(.caption)
                .foregroundStyle(.white.opacity(0.66))
            }
            .padding(22)
            .background(
                LinearGradient(
                    colors: [AlSaadBrand.emeraldDeep, AlSaadBrand.emerald],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                ),
                in: RoundedRectangle(cornerRadius: 25, style: .continuous)
            )
            .overlay {
                RoundedRectangle(cornerRadius: 25, style: .continuous)
                    .stroke(AlSaadBrand.gold.opacity(0.34), lineWidth: 1)
            }

            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                metric("الأوراد", value: payload.quran.completedWirds, icon: "checkmark.circle.fill")
                metric("الختمات", value: payload.quran.completedKhatmahs, icon: "book.closed.fill")
                metric("جلسات الحفظ", value: payload.quran.completedMemorizationSessions, icon: "waveform")
                metric("العلامات", value: payload.quran.bookmarks, icon: "bookmark.fill")
            }
        }
    }

    private func achievementsTab(_ payload: SaadImpactPayload) -> some View {
        VStack(spacing: 14) {
            HStack(spacing: 12) {
                metric("مفتوحة", value: payload.unlockedAchievements, icon: "checkmark.seal.fill")
                metric("الإجمالي", value: payload.totalAchievements, icon: "sparkles")
            }

            VStack(spacing: 10) {
                ForEach(payload.achievements) { achievement in
                    HStack(spacing: 12) {
                        Image(systemName: achievement.unlocked ? "checkmark.seal.fill" : "sparkles")
                            .font(.title3)
                            .foregroundStyle(achievement.unlocked ? AlSaadBrand.gold : AlSaadBrand.emerald)
                            .frame(width: 42, height: 42)
                            .background(AlSaadBrand.ivory.opacity(0.72), in: RoundedRectangle(cornerRadius: 13, style: .continuous))

                        VStack(alignment: .leading, spacing: 6) {
                            Text(achievement.titleAr)
                                .font(.subheadline.bold())
                                .foregroundStyle(AlSaadBrand.ink)
                            Text(achievement.unlocked ? "اكتمل الهدف" : "\(achievement.progress) من \(achievement.target)")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                            if !achievement.unlocked {
                                ProgressView(value: Double(achievement.percent), total: 100)
                                    .tint(AlSaadBrand.emerald)
                            }
                        }
                        Spacer(minLength: 0)
                        if !achievement.unlocked {
                            Text("\(achievement.percent)%")
                                .font(.caption.bold())
                                .foregroundStyle(AlSaadBrand.emerald)
                        }
                    }
                    .alSaadCard()
                }
            }
        }
    }

    private func reportTab(_ payload: SaadImpactPayload) -> some View {
        VStack(spacing: 12) {
            reportRow("مستوى الأثر", value: "\(payload.card.level)", icon: "chart.line.uptrend.xyaxis")
            reportRow("نقاط الأثر", value: "\(payload.card.totalPoints)", icon: "sparkles")
            reportRow("الأوراد المكتملة", value: "\(payload.quran.completedWirds)", icon: "checkmark.circle.fill")
            reportRow("الختمات المكتملة", value: "\(payload.quran.completedKhatmahs)", icon: "book.closed.fill")
            reportRow("جلسات الحفظ", value: "\(payload.quran.completedMemorizationSessions)", icon: "waveform")
            reportRow("خطط الحفظ", value: "\(payload.quran.completedMemorizationPlans)", icon: "list.bullet.clipboard.fill")
            reportRow(
                "متوسط تقييم الحفظ",
                value: payload.quran.averageMemorizationGrade.map { String(format: "%.1f", $0) } ?? "—",
                icon: "chart.bar.fill"
            )

            VStack(alignment: .leading, spacing: 6) {
                Label("خصوصيتك أولاً", systemImage: "lock.shield.fill")
                    .font(.headline)
                    .foregroundStyle(AlSaadBrand.emerald)
                Text("التقرير خاص بحسابك ولا يُنشر تلقائياً أو يدخل في ترتيب بين الأعضاء.")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .alSaadCard()
        }
    }

    private func metric(_ title: String, value: Int, icon: String) -> some View {
        VStack(spacing: 7) {
            Image(systemName: icon)
                .foregroundStyle(AlSaadBrand.gold)
            Text("\(value)")
                .font(.title2.bold())
                .foregroundStyle(AlSaadBrand.emeraldDeep)
            Text(title)
                .font(.caption)
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .alSaadCard()
    }

    private func reportRow(_ title: String, value: String, icon: String) -> some View {
        HStack(spacing: 12) {
            Image(systemName: icon)
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 38, height: 38)
                .background(AlSaadBrand.ivory.opacity(0.7), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            Text(title)
                .font(.subheadline)
                .foregroundStyle(AlSaadBrand.ink)
            Spacer()
            Text(value)
                .font(.headline)
                .foregroundStyle(AlSaadBrand.emeraldDeep)
        }
        .alSaadCard()
    }

    private func frameName(_ raw: String) -> String {
        switch raw {
        case "BRONZE": "برونزي"
        case "SILVER": "فضي"
        case "GOLD": "ذهبي"
        default: "كلاسيكي"
        }
    }
}
