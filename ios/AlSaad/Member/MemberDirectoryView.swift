import SwiftUI

@MainActor
struct MemberDirectoryView: View {
    @Environment(\.colorScheme) private var colorScheme
    @StateObject private var store = MemberDirectoryStore()

    private var hasQuery: Bool {
        store.query.trimmingCharacters(in: .whitespacesAndNewlines).count >= 2
    }

    var body: some View {
        ZStack {
            AlSaadScreenBackground()

            ScrollView(showsIndicators: false) {
                LazyVStack(spacing: 12) {
                    directoryHero

                    if !store.message.isEmpty {
                        statusBanner
                    }

                    if store.loading && store.results.isEmpty {
                        loadingCard
                    } else if !hasQuery {
                        searchPrompt
                    } else if store.results.isEmpty {
                        noResults
                    } else {
                        ForEach(store.results) { member in
                            NavigationLink {
                                MemberProfileView(publicId: member.publicId)
                            } label: {
                                memberCard(member)
                            }
                            .buttonStyle(.plain)
                            .onAppear {
                                if let last = store.results.last, member.id == last.id {
                                    Task { await store.loadMore() }
                                }
                            }
                        }

                        if store.loading {
                            ProgressView()
                                .tint(AlSaadBrand.gold)
                                .padding(.vertical, 12)
                        }
                    }
                }
                .padding(.horizontal, 14)
                .padding(.top, 12)
                .padding(.bottom, 24)
            }
        }
        .searchable(text: $store.query, prompt: "ابحث بالاسم أو معرّف العضو")
        .task(id: store.query) {
            try? await Task.sleep(nanoseconds: 350_000_000)
            guard !Task.isCancelled else { return }
            await store.search()
        }
    }

    private var directoryHero: some View {
        HStack(alignment: .center, spacing: 13) {
            VStack(alignment: .leading, spacing: 5) {
                Text("مجتمع السعد")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                Text("ابحث عن عضو")
                    .font(.title3.bold())
                    .foregroundStyle(.white)
                Text("تعرّف إلى أعضاء السعد وتواصل فقط عندما تسمح إعدادات الخصوصية بذلك.")
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.72))
                    .lineSpacing(3)
            }

            Spacer(minLength: 8)

            Image(systemName: "person.2.fill")
                .font(.title2.weight(.semibold))
                .foregroundStyle(AlSaadBrand.gold)
                .frame(width: 56, height: 56)
                .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                .overlay {
                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                        .stroke(AlSaadBrand.gold.opacity(0.24), lineWidth: 1)
                }
        }
        .alSaadHero()
    }

    private var statusBanner: some View {
        HStack(spacing: 8) {
            Image(systemName: "info.circle.fill")
                .foregroundStyle(AlSaadBrand.gold)
            Text(store.message)
                .font(.footnote.weight(.medium))
                .foregroundStyle(.secondary)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .alSaadCard()
    }

    private var loadingCard: some View {
        HStack(spacing: 10) {
            ProgressView()
                .tint(AlSaadBrand.gold)
            Text("جارٍ البحث عن أعضاء السعد…")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .alSaadCard()
    }

    private var searchPrompt: some View {
        VStack(spacing: 12) {
            Image(systemName: "magnifyingglass.circle.fill")
                .font(.system(size: 40))
                .foregroundStyle(AlSaadBrand.gold)
            Text("اكتب حرفين على الأقل للبحث")
                .font(.headline)
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
            Text("يمكنك البحث بالاسم الظاهر أو معرّف العضو.")
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .alSaadCard()
    }

    private var noResults: some View {
        VStack(spacing: 11) {
            Image(systemName: "person.crop.circle.badge.questionmark")
                .font(.system(size: 36))
                .foregroundStyle(AlSaadBrand.gold)
            Text("لم نجد عضواً مطابقاً")
                .font(.headline)
                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
            Text("جرّب اسماً آخر أو تأكد من معرّف العضو.")
                .font(.subheadline)
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
        .alSaadCard()
    }

    private func memberCard(_ member: MemberSearchResult) -> some View {
        HStack(spacing: 13) {
            MemberAvatarView(publicId: member.publicId, size: 50)

            VStack(alignment: .leading, spacing: 5) {
                Text(member.displayName)
                    .font(.headline)
                    .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                    .lineLimit(1)

                if let fullName = member.fullName, fullName != member.displayName {
                    Text(fullName)
                        .font(.subheadline)
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                }

                HStack(spacing: 6) {
                    if let city = member.city, !city.isEmpty {
                        Label(city, systemImage: "mappin")
                    }
                    if let country = member.countryCode, !country.isEmpty {
                        Text(country)
                    }
                }
                .font(.caption2.weight(.medium))
                .foregroundStyle(.secondary)
            }

            Spacer(minLength: 6)

            VStack(spacing: 7) {
                Image(systemName: member.canDirectMessage ? "message.fill" : "lock.fill")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(member.canDirectMessage ? AlSaadBrand.gold : Color.secondary)
                    .frame(width: 36, height: 36)
                    .background(
                        (member.canDirectMessage ? AlSaadBrand.emerald : Color.secondary).opacity(0.1),
                        in: RoundedRectangle(cornerRadius: 12, style: .continuous)
                    )
                Image(systemName: "chevron.left")
                    .font(.caption2.bold())
                    .foregroundStyle(AlSaadBrand.gold.opacity(0.7))
            }
        }
        .alSaadCard()
    }
}
