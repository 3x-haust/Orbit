import AppKit
import AVFoundation
import ScreenCaptureKit
@testable import Orbit

/// Records a window that changes for a few seconds and then stays still, with the real recorder,
/// and checks the video runs until the recording was stopped. A still window sends no new frames,
/// and the video used to end at its last change.
@main struct RecordingStillWindowTests {
    @MainActor static func main() async throws {
        let output = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
        _ = NSApplication.shared
        NSApp.setActivationPolicy(.accessory)
        guard CGPreflightScreenCaptureAccess(), let screen = NSScreen.main else {
            print("SKIP Screen Recording permission or a display is unavailable")
            exit(2)
        }
        UserDefaults.standard.setVolatileDomain([
            Pref.recordCountdown: 0, Pref.recordMic: false, Pref.recordSystemAudio: false,
            Pref.recordOpen: "none", Pref.recordClicks: false, Pref.recordCursor: false, Pref.recordFPS: 60,
        ], forName: UserDefaults.argumentDomain)

        var failed = 0, passed = 0
        func check(_ value: Bool, _ name: String) {
            if value { passed += 1 } else { failed += 1 }
            print("\(value ? "PASS" : "FAIL") \(name)")
            fflush(stdout)
        }

        for clicks in [false, true] {
            // Click rings make window recordings go through the frame painter.
            UserDefaults.standard.setVolatileDomain([
                Pref.recordCountdown: 0, Pref.recordMic: false, Pref.recordSystemAudio: false,
                Pref.recordOpen: "none", Pref.recordClicks: clicks, Pref.recordCursor: clicks, Pref.recordFPS: 60,
            ], forName: UserDefaults.argumentDomain)
            let label = clicks ? "with click rings" : "plain"
            let window = NSWindow(contentRect: NSRect(x: screen.frame.minX + 200, y: screen.frame.minY + 200, width: 640, height: 400),
                                  styleMask: [.borderless], backing: .buffered, defer: false)
            window.isReleasedWhenClosed = false
            window.backgroundColor = .darkGray
            window.orderFrontRegardless()
            try await Task.sleep(for: .milliseconds(400))

            let recorder = Recorder.shared
            recorder.start(target: RecordTarget(kind: .window, screen: screen, frame: window.frame,
                                                windowID: CGWindowID(window.windowNumber)))
            for _ in 0..<200 where !recorder.isRecording { try await Task.sleep(for: .milliseconds(25)) }
            check(recorder.isRecording, "\(label): recording starts")

            // Busy for 2 s (only gray pixels change), then still for 4 s.
            let began = Date()
            var frame = 0
            while Date().timeIntervalSince(began) < 6 {
                if Date().timeIntervalSince(began) < 2 {
                    frame += 1
                    window.backgroundColor = NSColor(white: CGFloat(frame % 20) / 20, alpha: 1)
                    window.displayIfNeeded()
                }
                try await Task.sleep(for: .milliseconds(16))
            }
            let recorded = Date().timeIntervalSince(began)
            recorder.stop()
            for _ in 0..<400 where recorder.state != .idle { try await Task.sleep(for: .milliseconds(25)) }
            window.orderOut(nil)

            check(QuickAccess.shared.items.count == 1, "\(label): stop delivers one recorded video")
            for capture in QuickAccess.shared.items {
                let destination = output.appendingPathComponent("still-window-\(clicks ? "clicks" : "plain").mp4")
                try? FileManager.default.removeItem(at: destination)
                try FileManager.default.moveItem(at: capture.fileURL, to: destination)
                let last = try await lastVideoSample(destination)
                print(String(format: "  recorded %.2fs, last video frame at %.2fs", recorded, last))
                check(last >= recorded - 0.5, "\(label): video keeps going while the window is still")
            }
            QuickAccess.shared.debugClear()
        }

        print("recording-still-window-tests: \(passed) passed, \(failed) failed")
        exit(failed == 0 ? 0 : 1)
    }

    /// Seconds from the first to the last video sample in the file itself (not the container's edit list).
    static func lastVideoSample(_ url: URL) async throws -> Double {
        let asset = AVURLAsset(url: url)
        guard let track = try await asset.loadTracks(withMediaType: .video).first else { return 0 }
        let reader = try AVAssetReader(asset: asset)
        let out = AVAssetReaderTrackOutput(track: track, outputSettings: nil)
        reader.add(out)
        reader.startReading()
        var first: CMTime?, last = CMTime.zero
        while let sample = out.copyNextSampleBuffer() {
            let time = sample.presentationTimeStamp
            guard time.isValid else { continue }
            if first == nil { first = time }
            last = max(last, time)
        }
        return CMTimeGetSeconds(CMTimeSubtract(last, first ?? .zero))
    }
}
