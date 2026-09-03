import AVFoundation
import SwiftUI

@MainActor
final class VoiceRecorder: NSObject, ObservableObject, AVAudioRecorderDelegate {
    @Published private(set) var isRecording = false
    @Published private(set) var duration: TimeInterval = 0
    @Published private(set) var recordedURL: URL?
    @Published var message = ""

    private var recorder: AVAudioRecorder?
    private var timer: Timer?

    func start() async {
        guard !isRecording else { return }
        message = ""
        discard()

        let granted = await withCheckedContinuation { continuation in
            AVAudioApplication.requestRecordPermission { allowed in
                continuation.resume(returning: allowed)
            }
        }
        guard granted else {
            message = "فعّل إذن الميكروفون من إعدادات الآيفون لإرسال رسالة صوتية."
            return
        }

        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playAndRecord, mode: .spokenAudio, options: [.defaultToSpeaker, .allowBluetooth])
            try session.setActive(true, options: .notifyOthersOnDeactivation)

            let url = FileManager.default.temporaryDirectory
                .appendingPathComponent("saad-voice-\(UUID().uuidString).m4a")
            let settings: [String: Any] = [
                AVFormatIDKey: Int(kAudioFormatMPEG4AAC),
                AVSampleRateKey: 44_100,
                AVNumberOfChannelsKey: 1,
                AVEncoderAudioQualityKey: AVAudioQuality.high.rawValue,
                AVEncoderBitRateKey: 64_000
            ]
            let recorder = try AVAudioRecorder(url: url, settings: settings)
            recorder.delegate = self
            recorder.isMeteringEnabled = true
            recorder.prepareToRecord()
            guard recorder.record(forDuration: 300) else {
                throw APIClientError.backend("تعذر بدء التسجيل الصوتي")
            }
            self.recorder = recorder
            self.recordedURL = url
            duration = 0
            isRecording = true
            timer = Timer.scheduledTimer(withTimeInterval: 0.2, repeats: true) { [weak self] _ in
                Task { @MainActor in
                    guard let self, let recorder = self.recorder else { return }
                    self.duration = min(recorder.currentTime, 300)
                    if recorder.currentTime >= 300 {
                        self.stop()
                    }
                }
            }
        } catch {
            message = error.localizedDescription
            stopSession()
        }
    }

    func stop() {
        guard isRecording else { return }
        duration = min(recorder?.currentTime ?? duration, 300)
        recorder?.stop()
        recorder = nil
        timer?.invalidate()
        timer = nil
        isRecording = false
        stopSession()
    }

    func cancel() {
        let url = recordedURL
        stop()
        if let url { try? FileManager.default.removeItem(at: url) }
        recordedURL = nil
        duration = 0
        message = ""
    }

    func discard() {
        if isRecording { stop() }
        if let recordedURL { try? FileManager.default.removeItem(at: recordedURL) }
        recordedURL = nil
        duration = 0
    }

    func audioRecorderDidFinishRecording(_ recorder: AVAudioRecorder, successfully flag: Bool) {
        timer?.invalidate()
        timer = nil
        isRecording = false
        duration = min(recorder.currentTime, 300)
        self.recorder = nil
        stopSession()
        if !flag {
            message = "تعذر حفظ التسجيل الصوتي."
            discard()
        }
    }

    private func stopSession() {
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }
}

@MainActor
final class VoiceMessagePlayerStore: NSObject, ObservableObject, AVAudioPlayerDelegate {
    @Published private(set) var loading = false
    @Published private(set) var isPlaying = false
    @Published var message = ""

    private var player: AVAudioPlayer?
    private var cachedURL: URL?

    func toggle(conversationPublicId: String, messagePublicId: String) async {
        if let player {
            if player.isPlaying {
                player.pause()
                isPlaying = false
            } else {
                player.play()
                isPlaying = true
            }
            return
        }

        guard !loading else { return }
        loading = true
        message = ""
        defer { loading = false }
        do {
            let data = try await APIClient.shared.directVoiceData(
                conversationPublicId: conversationPublicId,
                messagePublicId: messagePublicId
            )
            let url = FileManager.default.temporaryDirectory
                .appendingPathComponent("saad-play-\(messagePublicId).m4a")
            try data.write(to: url, options: .atomic)
            cachedURL = url
            let player = try AVAudioPlayer(contentsOf: url)
            player.delegate = self
            player.prepareToPlay()
            self.player = player
            player.play()
            isPlaying = true
        } catch {
            message = error.localizedDescription
        }
    }

    func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
        isPlaying = false
    }

    deinit {
        if let cachedURL { try? FileManager.default.removeItem(at: cachedURL) }
    }
}

struct VoiceMessagePlayer: View {
    let conversationPublicId: String
    let messagePublicId: String
    let durationMs: Int?
    @StateObject private var store = VoiceMessagePlayerStore()

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            Button {
                Task {
                    await store.toggle(
                        conversationPublicId: conversationPublicId,
                        messagePublicId: messagePublicId
                    )
                }
            } label: {
                HStack(spacing: 9) {
                    Group {
                        if store.loading {
                            ProgressView()
                        } else {
                            Image(systemName: store.isPlaying ? "pause.fill" : "play.fill")
                        }
                    }
                    .frame(width: 28, height: 28)

                    Image(systemName: "waveform")
                        .font(.title3.weight(.medium))

                    Spacer(minLength: 8)

                    Text(Self.durationLabel(durationMs))
                        .font(.caption.monospacedDigit())
                }
                .foregroundStyle(AlSaadBrand.emerald)
                .padding(.horizontal, 11)
                .frame(minWidth: 190, minHeight: 42)
                .background(AlSaadBrand.emerald.opacity(0.08), in: Capsule())
            }
            .buttonStyle(.plain)

            if !store.message.isEmpty {
                Text(store.message)
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            }
        }
    }

    private static func durationLabel(_ durationMs: Int?) -> String {
        let seconds = max((durationMs ?? 0) / 1000, 0)
        return String(format: "%d:%02d", seconds / 60, seconds % 60)
    }
}
