import SwiftUI

@MainActor
struct MemberDirectoryView: View {
    @StateObject private var store = MemberDirectoryStore()

    var body: some View {
        NavigationStack {
            List {
                if !store.message.isEmpty {
                    Section {
                        Text(store.message)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }

                ForEach(store.results) { member in
                    NavigationLink {
                        MemberProfileView(publicId: member.publicId)
                    } label: {
                        HStack(spacing: 12) {
                            MemberAvatarView(publicId: member.publicId, size: 46)
                            VStack(alignment: .leading, spacing: 4) {
                                Text(member.displayName)
                                    .font(.headline)
                                if let fullName = member.fullName, fullName != member.displayName {
                                    Text(fullName)
                                        .font(.subheadline)
                                        .foregroundStyle(.secondary)
                                }
                                HStack(spacing: 6) {
                                    if let city = member.city, !city.isEmpty {
                                        Text(city)
                                    }
                                    if let country = member.countryCode, !country.isEmpty {
                                        Text(country)
                                    }
                                }
                                .font(.caption)
                                .foregroundStyle(.secondary)
                            }
                            Spacer()
                            if member.canDirectMessage {
                                Image(systemName: "message.fill")
                                    .foregroundStyle(.tint)
                            }
                        }
                        .padding(.vertical, 4)
                    }
                    .onAppear {
                        if let last = store.results.last, member.id == last.id {
                            Task { await store.loadMore() }
                        }
                    }
                }

                if store.loading {
                    HStack {
                        Spacer()
                        ProgressView()
                        Spacer()
                    }
                }
            }
            .navigationTitle("الأعضاء")
            .searchable(text: $store.query, prompt: "ابحث بالاسم أو معرّف العضو")
            .task(id: store.query) {
                try? await Task.sleep(nanoseconds: 350_000_000)
                guard !Task.isCancelled else { return }
                await store.search()
            }
        }
    }
}
