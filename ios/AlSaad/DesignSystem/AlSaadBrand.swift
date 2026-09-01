import SwiftUI

/// الهوية البصرية المعتمدة للسعد.
/// أي تغيير في هذه القيم أو الشعار يحتاج اعتماداً صريحاً جديداً.
enum AlSaadBrand {
    static let emerald = Color(red: 15 / 255, green: 104 / 255, blue: 79 / 255)
    static let emeraldDeep = Color(red: 11 / 255, green: 61 / 255, blue: 46 / 255)
    static let gold = Color(red: 212 / 255, green: 175 / 255, blue: 55 / 255)
    static let ivory = Color(red: 247 / 255, green: 241 / 255, blue: 230 / 255)
    static let ink = Color(red: 11 / 255, green: 29 / 255, blue: 42 / 255)
    static let night = Color(red: 6 / 255, green: 19 / 255, blue: 15 / 255)
    static let nightRaised = Color(red: 12 / 255, green: 33 / 255, blue: 28 / 255)
    static let danger = Color(red: 158 / 255, green: 43 / 255, blue: 42 / 255)
}

enum AlSaadAppearanceMode: String, CaseIterable, Identifiable {
    case system
    case light
    case dark

    var id: String { rawValue }

    var title: String {
        switch self {
        case .system: return "تلقائي"
        case .light: return "فاتح"
        case .dark: return "داكن"
        }
    }

    var colorScheme: ColorScheme? {
        switch self {
        case .system: return nil
        case .light: return .light
        case .dark: return .dark
        }
    }
}

struct AlSaadApprovedLogo: View {
    var width: CGFloat = 176

    var body: some View {
        Image("AlSaadApprovedLogo")
            .resizable()
            .interpolation(.high)
            .antialiased(true)
            .scaledToFit()
            .frame(width: width)
            .accessibilityLabel("شعار السعد")
    }
}

struct AlSaadScreenBackground: View {
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    var body: some View {
        ZStack {
            if colorScheme == .dark {
                AlSaadBrand.night
            } else {
                AlSaadBrand.ivory.opacity(reduceTransparency ? 1 : 0.72)
            }

            RadialGradient(
                colors: [
                    AlSaadBrand.gold.opacity(reduceTransparency ? 0 : (colorScheme == .dark ? 0.12 : 0.16)),
                    .clear,
                ],
                center: .topTrailing,
                startRadius: 8,
                endRadius: 330
            )

            RadialGradient(
                colors: [
                    AlSaadBrand.emerald.opacity(reduceTransparency ? 0 : (colorScheme == .dark ? 0.14 : 0.11)),
                    .clear,
                ],
                center: .bottomLeading,
                startRadius: 18,
                endRadius: 390
            )
        }
        .ignoresSafeArea()
        .accessibilityHidden(true)
    }
}

struct AlSaadPrimaryButtonStyle: ButtonStyle {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.accessibilityDifferentiateWithoutColor) private var differentiateWithoutColor

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline.weight(.semibold))
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 13)
            .padding(.horizontal, 18)
            .background(
                LinearGradient(
                    colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                ),
                in: RoundedRectangle(cornerRadius: 16, style: .continuous)
            )
            .overlay {
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .stroke(
                        AlSaadBrand.gold.opacity(0.8),
                        lineWidth: differentiateWithoutColor ? 2 : 1
                    )
            }
            .shadow(
                color: AlSaadBrand.emeraldDeep.opacity(isEnabled ? 0.18 : 0),
                radius: 10,
                y: 5
            )
            .opacity(isEnabled ? (configuration.isPressed ? 0.86 : 1) : 0.42)
            .scaleEffect(reduceMotion ? 1 : (configuration.isPressed ? 0.985 : 1))
            .animation(reduceMotion ? nil : .easeOut(duration: 0.12), value: configuration.isPressed)
    }
}

struct AlSaadSecondaryButtonStyle: ButtonStyle {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.colorScheme) private var colorScheme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.accessibilityDifferentiateWithoutColor) private var differentiateWithoutColor

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline.weight(.semibold))
            .foregroundStyle(colorScheme == .dark ? AlSaadBrand.gold : AlSaadBrand.emeraldDeep)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
            .padding(.horizontal, 18)
            .background(
                colorScheme == .dark ? AlSaadBrand.nightRaised : AlSaadBrand.ivory,
                in: RoundedRectangle(cornerRadius: 16, style: .continuous)
            )
            .overlay {
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .stroke(
                        AlSaadBrand.gold.opacity(0.72),
                        lineWidth: differentiateWithoutColor ? 2 : 1
                    )
            }
            .opacity(isEnabled ? (configuration.isPressed ? 0.8 : 1) : 0.42)
            .scaleEffect(reduceMotion ? 1 : (configuration.isPressed ? 0.985 : 1))
            .animation(reduceMotion ? nil : .easeOut(duration: 0.12), value: configuration.isPressed)
    }
}

struct AlSaadDangerButtonStyle: ButtonStyle {
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.accessibilityDifferentiateWithoutColor) private var differentiateWithoutColor

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline.weight(.semibold))
            .foregroundStyle(.white)
            .frame(maxWidth: .infinity)
            .padding(.vertical, 12)
            .padding(.horizontal, 18)
            .background(AlSaadBrand.danger, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            .overlay {
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .stroke(
                        AlSaadBrand.gold.opacity(0.72),
                        lineWidth: differentiateWithoutColor ? 2 : 1
                    )
            }
            .opacity(isEnabled ? (configuration.isPressed ? 0.82 : 1) : 0.42)
    }
}

struct AlSaadCardModifier: ViewModifier {
    @Environment(\.colorScheme) private var colorScheme

    func body(content: Content) -> some View {
        content
            .padding(20)
            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 22, style: .continuous))
            .overlay {
                RoundedRectangle(cornerRadius: 22, style: .continuous)
                    .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.28 : 0.2), lineWidth: 1)
            }
            .shadow(
                color: (colorScheme == .dark ? Color.black : AlSaadBrand.ink).opacity(colorScheme == .dark ? 0.2 : 0.055),
                radius: 18,
                y: 8
            )
    }
}

struct AlSaadHeroModifier: ViewModifier {
    func body(content: Content) -> some View {
        content
            .padding(22)
            .foregroundStyle(.white)
            .background(
                LinearGradient(
                    colors: [AlSaadBrand.emerald, AlSaadBrand.emeraldDeep, AlSaadBrand.ink],
                    startPoint: .topTrailing,
                    endPoint: .bottomLeading
                ),
                in: RoundedRectangle(cornerRadius: 28, style: .continuous)
            )
            .overlay {
                RoundedRectangle(cornerRadius: 28, style: .continuous)
                    .stroke(AlSaadBrand.gold.opacity(0.34), lineWidth: 1)
            }
            .shadow(color: AlSaadBrand.ink.opacity(0.18), radius: 22, y: 11)
    }
}

extension View {
    func alSaadCard() -> some View {
        modifier(AlSaadCardModifier())
    }

    func alSaadHero() -> some View {
        modifier(AlSaadHeroModifier())
    }
}
