import AVFoundation
import Vision

/// One face check against the enrolled face: runs the camera until a few frames in a row match,
/// or the time runs out. Used by App Lock and by Mac unlock.
@MainActor
final class FaceMatcher {
    enum Event: Equatable {
        case noFace
        case tooFar
        case blink
        /// 0…1 as consecutive frames match.
        case progress(Double)
        case matched
        case notMatched
        case failed
    }

    enum Unavailable {
        case notEnrolled
        case cameraOff
    }

    static var unavailable: Unavailable? {
        if !FaceStore.isEnrolled { return .notEnrolled }
        if !FaceScanner.authorized { return .cameraOff }
        return nil
    }

    private let onEvent: (Event) -> Void
    private var scanner: FaceScanner?
    private var enrolled: [VNFeaturePrintObservation] = []
    private var threshold: Float = 0
    private var comparison: FaceMatchProgress.Comparison = .closest
    private var progress = FaceMatchProgress()
    private var blink = BlinkDetector()
    private var requireBlink = false
    private var timeout: DispatchWorkItem?
    private var done = false

    var session: AVCaptureSession? { scanner?.session }

    init(onEvent: @escaping (Event) -> Void) {
        self.onEvent = onEvent
    }

    /// False when there's no face to compare against or the camera won't start.
    func start(timeout seconds: TimeInterval, mode: FaceScanMode = .standard) -> Bool {
        guard FaceScanner.authorized else { AppLockLog.write("scan: camera not authorized"); return false }
        let lockGraceEnd: Date?
        if case .lockScreen(let graceEnd) = mode {
            lockGraceEnd = graceEnd
            enrolled = FaceStore.lockScreenSamples
        } else {
            lockGraceEnd = nil
            enrolled = FaceStore.load()
        }
        guard !enrolled.isEmpty else {
            let reason: String
            if case .lockScreen = mode { reason = "face not loaded before locking" }
            else { reason = FaceStore.diagnose() }
            AppLockLog.write("scan: no enrolled face could be read (\(reason))")
            return false
        }
        requireBlink = mode.requiresStrictMatchAndBlink || Pref.defaults.bool(forKey: Pref.appLockLiveness)
        let selected = FaceStore.Strictness(rawValue: Pref.defaults.string(forKey: Pref.appLockStrictness) ?? "") ?? .normal
        let strictness: FaceStore.Strictness = mode.requiresStrictMatchAndBlink ? .strict : selected
        guard let threshold = FaceStore.threshold(for: enrolled, strictness: strictness) else {
            AppLockLog.write("scan: enrollment does not support the selected match mode")
            return false
        }
        self.threshold = threshold
        comparison = strictness == .strict ? .majority : .closest
        let s = FaceScanner()
        let started = s.start(cameraID: Pref.defaults.string(forKey: Pref.appLockCamera)) { [weak self] reading in
            // Warm the camera immediately, but ignore readings during the lock grace period.
            if let lockGraceEnd, Date() < lockGraceEnd { return }
            DispatchQueue.main.async { MainActor.assumeIsolated { self?.handle(reading) } }
        }
        guard started else { return false }
        scanner = s
        let work = DispatchWorkItem { [weak self] in
            MainActor.assumeIsolated {
                guard let self else { return }
                self.finish(self.progress.hasConsistentMismatch ? .notMatched : .failed)
            }
        }
        timeout = work
        DispatchQueue.main.asyncAfter(deadline: .now() + seconds, execute: work)
        return true
    }

    /// Turns the camera off; no further events.
    func stop() {
        done = true
        timeout?.cancel()
        timeout = nil
        scanner?.stop()
        scanner = nil
    }

    private func handle(_ r: FaceScanner.Reading) {
        guard !done else { return }
        guard r.face else {
            progress.record(.unusable)
            blink = BlinkDetector()
            onEvent(.noFace)
            return
        }
        if r.tooFar {
            progress.record(.unusable)
            blink = BlinkDetector()
            onEvent(.tooFar)
            return
        }
        guard let print = r.print else {
            progress.record(.unusable)
            blink = BlinkDetector()
            onEvent(.progress(0))
            return
        }
        let distances = enrolled.map { sample -> Float? in
            var d: Float = 0
            return (try? print.computeDistance(&d, to: sample)) != nil ? d : nil
        }
        let frame = FaceMatchProgress.classify(distances: distances, threshold: threshold, comparison: comparison)
        progress.record(frame)
        if frame == .matched {
            blink.add(r.eyeOpenness)
        } else {
            blink = BlinkDetector()
        }
        if progress.matchingFrames >= FaceMatchProgress.requiredFrames {
            if requireBlink, !blink.blinked {
                // Do not prompt for a blink until the detector can actually count it.
                onEvent(blink.ready ? .blink : .progress(0.9))
                return
            }
            finish(.matched)
        } else {
            onEvent(.progress(Double(progress.matchingFrames) / Double(FaceMatchProgress.requiredFrames)))
        }
    }

    private func finish(_ event: Event) {
        guard !done else { return }
        stop()
        if event == .matched { onEvent(.progress(1)) }
        onEvent(event)
    }
}
