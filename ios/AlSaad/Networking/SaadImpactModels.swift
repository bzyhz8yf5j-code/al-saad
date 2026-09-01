import Foundation

struct SaadImpactPayload: Decodable, Sendable {
    struct Identity: Decodable, Sendable {
        struct Location: Decodable, Sendable {
            let countryCode: String?
            let city: String?
        }

        let publicId: String
        let fullName: String
        let displayName: String
        let biography: String?
        let location: Location
        let memberSince: String
    }

    struct Card: Decodable, Sendable {
        let level: Int
        let totalPoints: Int
        let nextLevelAt: Int
        let levelProgress: Int
        let frame: String
    }

    struct Quran: Decodable, Sendable {
        let bookmarks: Int
        let completedWirds: Int
        let completedKhatmahs: Int
        let completedMemorizationSessions: Int
        let completedMemorizationPlans: Int
        let averageMemorizationGrade: Double?
    }

    let identity: Identity
    let card: Card
    let quran: Quran
    let achievements: [SaadImpactAchievement]
    let unlockedAchievements: Int
    let totalAchievements: Int
}

struct SaadImpactAchievement: Decodable, Identifiable, Sendable {
    let code: String
    let titleAr: String
    let unlocked: Bool
    let progress: Int
    let target: Int

    var id: String { code }

    var percent: Int {
        guard target > 0 else { return 100 }
        return min(100, max(0, Int((Double(progress) / Double(target) * 100).rounded())))
    }
}

enum SaadGrowthStage: String, CaseIterable, Equatable, Sendable {
    case seed
    case sprout
    case sapling
    case growing
    case shade

    var title: String {
        switch self {
        case .seed: "بذرة الأثر"
        case .sprout: "غرسة السعد"
        case .sapling: "شتلة ثابتة"
        case .growing: "شجرة نامية"
        case .shade: "شجرة وارفة"
        }
    }

    var detail: String {
        switch self {
        case .seed: "بداية هادئة، وكل خطوة نافعة تضع أول الجذور."
        case .sprout: "بدأ الأثر يظهر مع الاستمرار وفتحت الغرسة أوراقها الأولى."
        case .sapling: "الورد والقراءة والحفظ صنعوا مرحلة أكثر ثباتاً."
        case .growing: "الإنجازات المفتوحة أصبحت فروعاً أوضح في شجرة الأثر."
        case .shade: "مرحلة متقدمة تعبّر عن التراكم الهادئ للأثر بلا منافسة."
        }
    }

    var minimumLevel: Int {
        switch self {
        case .seed: 1
        case .sprout: 2
        case .sapling: 4
        case .growing: 6
        case .shade: 9
        }
    }

    var maximumLevel: Int? {
        switch self {
        case .seed: 1
        case .sprout: 3
        case .sapling: 5
        case .growing: 8
        case .shade: nil
        }
    }

    static func resolve(level: Int) -> SaadGrowthStage {
        let safe = max(1, level)
        return allCases.first { stage in
            guard safe >= stage.minimumLevel else { return false }
            guard let maximum = stage.maximumLevel else { return true }
            return safe <= maximum
        } ?? .seed
    }

    static func progress(level: Int, levelProgress: Int) -> Int {
        let stage = resolve(level: level)
        guard let maximum = stage.maximumLevel else { return 100 }
        let span = maximum - stage.minimumLevel + 1
        let completed = max(0, level - stage.minimumLevel)
        let withinLevel = Double(min(max(levelProgress, 0), 100)) / 100
        let value = (Double(completed) + withinLevel) / Double(span) * 100
        return min(100, max(0, Int(value.rounded())))
    }
}
