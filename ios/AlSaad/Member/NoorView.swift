import SwiftUI

struct NoorView: View {
    @EnvironmentObject private var session: SessionStore

    private var name: String {
        session.member?.profile?.displayName
            ?? session.member?.profile?.fullName
            ?? session.member?.email?.split(separator: "@").first.map(String.init)
            ?? "عضو السعد"
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("السلام عليكم، \(name)")
                            .font(.title2.bold())
                        Text("هذه قاعة النور؛ بداية هادئة تساعدك على أول ورد وذكر ومحراب الصلاة.")
                            .foregroundStyle(.secondary)
                    }

                    NoorCard(
                        icon: "book.closed.fill",
                        title: "أول ورد",
                        text: "ابدأ بما تيسّر لك اليوم، وسيُربط الورد القرآني بالنص المعتمد بعد اعتماد مصدر القرآن الرسمي."
                    )
                    NoorCard(
                        icon: "hands.sparkles.fill",
                        title: "ذكر اليوم",
                        text: "سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر."
                    )
                    NoorCard(
                        icon: "moon.stars.fill",
                        title: "محراب السعد",
                        text: "افتح تبويب محراب السعد لتنزيل مواقيت سبعة أيام وتفعيل منبّه الصلاة المحلي."
                    )
                    NoorCard(
                        icon: "person.3.fill",
                        title: "مجتمع السعد",
                        text: "ابحث عن الأعضاء، تابع مجموعاتك، واستقبل الدعوات مع احترام الخصوصية والحظر."
                    )
                }
                .padding(20)
            }
            .navigationTitle("قاعة النور")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    NavigationLink {
                        NotificationCenterView()
                    } label: {
                        Image(systemName: "bell.fill")
                    }
                    .accessibilityLabel("إشعارات السعد")
                }
            }
        }
    }
}

private struct NoorCard: View {
    let icon: String
    let title: String
    let text: String

    var body: some View {
        HStack(alignment: .top, spacing: 14) {
            Image(systemName: icon)
                .font(.title2)
                .foregroundStyle(.tint)
                .frame(width: 38)
            VStack(alignment: .leading, spacing: 6) {
                Text(title).font(.headline)
                Text(text)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
        }
        .padding(18)
        .background(.background, in: RoundedRectangle(cornerRadius: 20, style: .continuous))
    }
}
