import SwiftUI

@MainActor
struct RahmatView: View {
    @State private var section = 0

    var body: some View {
        VStack(spacing: 0) {
            Picker("رحمات السعد", selection: $section) {
                Text("الدعاء").tag(0)
                Text("نور باقٍ").tag(1)
            }
            .pickerStyle(.segmented)
            .padding(.horizontal, 14)
            .padding(.vertical, 10)

            Divider()

            Group {
                if section == 0 {
                    DuaView()
                } else {
                    LastingLightView()
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .navigationTitle("رحمات السعد")
        .navigationBarTitleDisplayMode(.inline)
    }
}
