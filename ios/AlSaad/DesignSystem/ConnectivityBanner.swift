import SwiftUI

struct ConnectivityBanner: View {
    @EnvironmentObject private var connectivity: ConnectivityStore
    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        if shouldShow {
            HStack(spacing: 12) {
                Image(systemName: iconName)
                    .font(.system(size: 16, weight: .bold))
                    .foregroundStyle(AlSaadBrand.gold)
                    .frame(width: 34, height: 34)
                    .background(
                        AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.12 : 0.1),
                        in: RoundedRectangle(cornerRadius: 11, style: .continuous)
                    )

                VStack(alignment: .leading, spacing: 3) {
                    Text(title)
                        .font(.subheadline.weight(.bold))
                        .foregroundStyle(colorScheme == .dark ? .white : AlSaadBrand.ink)

                    Text(connectivity.connectionHint)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .lineLimit(2)
                }
                .frame(maxWidth: .infinity, alignment: .leading)

                Text(badge)
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(AlSaadBrand.gold)
                    .padding(.horizontal, 9)
                    .padding(.vertical, 6)
                    .background(
                        AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.1 : 0.08),
                        in: Capsule()
                    )
            }
            .padding(12)
            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 18, style: .continuous))
            .overlay {
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .stroke(AlSaadBrand.gold.opacity(colorScheme == .dark ? 0.3 : 0.22), lineWidth: 1)
            }
            .shadow(color: Color.black.opacity(colorScheme == .dark ? 0.24 : 0.08), radius: 18, y: 8)
            .padding(.horizontal, 14)
            .padding(.top, 8)
            .accessibilityElement(children: .combine)
            .accessibilityLabel("حالة الاتصال. \(title). \(connectivity.connectionHint)")
            .transition(.move(edge: .top).combined(with: .opacity))
        }
    }

    private var shouldShow: Bool {
        !connectivity.isConnected || connectivity.isConstrained || connectivity.isExpensive
    }

    private var title: String {
        if !connectivity.isConnected { return "أنت الآن دون اتصال" }
        if connectivity.isConstrained { return "وضع البيانات المنخفضة نشط" }
        return "شبكة محدودة البيانات"
    }

    private var badge: String {
        if !connectivity.isConnected { return "دون اتصال" }
        return "وضع خفيف"
    }

    private var iconName: String {
        connectivity.isConnected ? "leaf.fill" : "wifi.slash"
    }
}
