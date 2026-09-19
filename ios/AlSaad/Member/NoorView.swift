import SwiftUI

struct NoorView: View {
    @EnvironmentObject private var session: SessionStore
    @Environment(\.colorScheme) private var colorScheme

    private let columns = [
        GridItem(.flexible(), spacing: 12),
        GridItem(.flexible(), spacing: 12)
    ]

    private var name: String {
        session.member?.profile?.displayName
            ?? session.member?.profile?.fullName
            ?? session.member?.email?.split(separator: "@").first.map(String.init)
            ?? "عضو السعد"
    }

    var body: some View {
        NavigationStack {
            ZStack {
                AlSaadScreenBackground()

                ScrollView {
                    VStack(alignment: .leading, spacing: 18) {
                        VStack(alignment: .leading, spacing: 6) {
                            Text("أهلاً بك")
                                .font(.subheadline.weight(.semibold))
                                .foregroundStyle(.secondary)
                            Text(name)
                                .font(.title.bold())
                                .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                            Text("كل خدمة في مكانها الصحيح، وبأبسط صورة ممكنة.")
                                .font(.subheadline)
                                .foregroundStyle(.secondary)
                        }

                        LazyVGrid(columns: columns, spacing: 12) {
                            NavigationLink {
                                GroupsView()
                            } label: {
                                HomeDestinationCard(
                                    icon: "person.3.fill",
                                    title: "المجالس",
                                    subtitle: "مجالس القرآن والصوت"
                                )
                            }

                            NavigationLink {
                                MushafView()
                            } label: {
                                HomeDestinationCard(
                                    icon: "book.closed.fill",
                                    title: "القرآن الكريم",
                                    subtitle: "قراءة وحفظ الموضع"
                                )
                            }

                            NavigationLink {
                                RahmatView()
                            } label: {
                                HomeDestinationCard(
                                    icon: "heart.fill",
                                    title: "رحمات السعد",
                                    subtitle: "الدعاء ونور باقٍ"
                                )
                            }

                            NavigationLink {
                                FamilyView()
                            } label: {
                                HomeDestinationCard(
                                    icon: "person.2.fill",
                                    title: "سعد الأسرة",
                                    subtitle: "مساحة الأسرة"
                                )
                            }

                            NavigationLink {
                                MessagesInboxView()
                            } label: {
                                HomeDestinationCard(
                                    icon: "envelope.fill",
                                    title: "الرسائل",
                                    subtitle: "محادثاتك"
                                )
                            }

                            NavigationLink {
                                AccountView()
                            } label: {
                                HomeDestinationCard(
                                    icon: "person.crop.circle.fill",
                                    title: "حسابي",
                                    subtitle: "الملف والخصوصية"
                                )
                            }
                        }

                        MemberStatusStripView()
                            .padding(.top, 4)

                        NavigationLink {
                            CommunityHubView()
                        } label: {
                            HStack(spacing: 12) {
                                Image(systemName: "person.3.fill")
                                    .foregroundStyle(AlSaadBrand.gold)
                                    .frame(width: 40, height: 40)
                                    .background(AlSaadBrand.navy.opacity(0.08), in: RoundedRectangle(cornerRadius: 13, style: .continuous))
                                VStack(alignment: .leading, spacing: 3) {
                                    Text("مجتمع السعد وقريب منك")
                                        .font(.subheadline.bold())
                                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                                    Text("الأعضاء، المساجد القريبة، وبذرة السعد")
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                                Spacer()
                                Image(systemName: "chevron.left")
                                    .font(.caption.bold())
                                    .foregroundStyle(AlSaadBrand.gold)
                            }
                            .padding(14)
                            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
                            .overlay {
                                RoundedRectangle(cornerRadius: 18, style: .continuous)
                                    .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.24 : 0.15), lineWidth: 1)
                            }
                        }
                        .buttonStyle(.plain)
                    }
                    .padding(.horizontal, 18)
                    .padding(.top, 18)
                    .padding(.bottom, 32)
                }
            }
            .navigationTitle("الرئيسية")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    NavigationLink {
                        NotificationCenterView()
                    } label: {
                        Image(systemName: "bell.fill")
                            .foregroundStyle(AlSaadBrand.gold)
                            .frame(width: 36, height: 36)
                            .background(.thinMaterial, in: Circle())
                    }
                    .accessibilityLabel("إشعارات السعد")
                }
            }
        }
    }
}

private struct HomeDestinationCard: View {
    @Environment(\.colorScheme) private var colorScheme
    let icon: String
    let title: String
    let subtitle: String

    var body: some View {
        VStack(spacing: 12) {
            Image(systemName: icon)
                .font(.title2.weight(.semibold))
                .foregroundStyle(colorScheme == .dark ? AlSaadBrand.goldLight : AlSaadBrand.navy)
                .frame(width: 52, height: 52)
                .background(AlSaadBrand.gold.opacity(0.18), in: RoundedRectangle(cornerRadius: 16, style: .continuous))

            VStack(spacing: 4) {
                Text(title)
                    .font(.headline)
                    .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)
                    .multilineTextAlignment(.center)

                Text(subtitle)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
                    .lineLimit(2)
            }
        }
        .frame(maxWidth: .infinity, minHeight: 142)
        .padding(14)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.22 : 0.14), lineWidth: 1)
        }
    }
}
