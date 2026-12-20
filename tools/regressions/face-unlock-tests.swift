import Foundation

@main enum FaceUnlockTests {
    static func main() {
        checkLockScreenTiming()
        checkImmediateCamera()
        checkSetupPolicy()
        checkRetryLimit()
        checkFaceMatchProgress()
        checkStrictFaceComparison()
    }

    private static func checkLockScreenTiming() {
        let origin = Date(timeIntervalSinceReferenceDate: 0)
        func time(_ seconds: TimeInterval) -> Date { origin.addingTimeInterval(seconds) }

        var timing = LockScreenScanTiming()
        timing.beginLock(at: origin)

        precondition(!timing.shouldStopWatching(isLocked: false, at: time(0.4)))
        precondition(!timing.shouldStopWatching(isLocked: true, at: time(0.8)))
        precondition(!timing.shouldStopWatching(isLocked: false, at: time(2)))
        precondition(timing.shouldStopWatching(isLocked: false, at: time(3.6)))
        print("PASS: a transient unlocked sample does not stop watching; sustained unlocked samples do")

        timing.beginLock(at: time(10))
        precondition(!timing.shouldStopWatching(isLocked: false, at: time(10.4)))
        precondition(!timing.canScan(at: time(11)))
        precondition(timing.canScan(at: time(11.1)))
        print("PASS: a new lock clears earlier samples and keeps a one-second grace period")

        let earlyWake = time(10.1)
        precondition(!timing.displayDidWake(at: earlyWake))
        precondition(!timing.hasRecentDisplayWake(at: earlyWake))
        timing.displayDidSleep()
        precondition(timing.displayDidWake(at: earlyWake))
        precondition(!timing.displayDidWake(at: time(10.2)))
        timing.beginLock(at: time(10.3))
        precondition(!timing.canScan(at: time(10.3)))
        precondition(timing.hasRecentDisplayWake(at: time(10.3)))
        precondition(!timing.hasRecentDisplayWake(at: time(12.2)))
        print("PASS: only a sleep-to-wake transition persists across a late lock notification")

        timing.displayDidSleep()
        precondition(timing.displayDidWake(at: time(16)))
        timing.endLock()
        precondition(!timing.hasRecentDisplayWake(at: time(16.1)))
        timing.beginLock(at: time(16.2))
        precondition(!timing.hasRecentDisplayWake(at: time(16.2)))
        precondition(!timing.canScan(at: time(16.2)))
        let wakeDelays = LockScreenScanTiming.wakeRetryDelays
        precondition(wakeDelays.first == 0.15)
        precondition(timing.canScan(at: time(16.2 + wakeDelays[2])))
        print("PASS: unlock discards wake evidence; wake retries start promptly and outlast the input grace")

        timing.beginLock(at: time(20))
        precondition(!timing.detectedInput(idle: 0.2, at: time(20.4)))
        precondition(!timing.detectedInput(idle: 0.6, at: time(21.2)))
        precondition(!timing.detectedInput(idle: 1.1, at: time(21.7)))
        print("PASS: a late poll does not promote input from within the lock grace period")

        precondition(timing.detectedInput(idle: 0.8, at: time(26)))
        precondition(!timing.detectedInput(idle: 1.2, at: time(26.4)))
        precondition(!timing.detectedInput(idle: 1.58, at: time(26.8)))
        precondition(timing.detectedInput(idle: 0.2, at: time(27.1)))
        print("PASS: detects a recent input after a delayed poll without processing it twice")

        precondition(!timing.detectedInput(idle: -.infinity, at: time(30)))
        precondition(!timing.detectedInput(idle: -1, at: time(30)))
        precondition(!timing.detectedInput(idle: .nan, at: time(30)))
        precondition(!timing.detectedInput(idle: 2, at: time(30)))
        precondition(timing.detectedInput(idle: 0.1, at: time(30.3)))
        print("PASS: ignores invalid and stale samples without swallowing the next input")
    }

    private static func checkRetryLimit() {
        let start = Date(timeIntervalSinceReferenceDate: 500)
        var timing = LockScreenScanTiming()
        timing.beginLock(at: start, scanImmediately: true)
        precondition(timing.takeLockScan(isLocked: true, displayAwake: true))
        precondition(timing.scanMode.requiresStrictMatchAndBlink)
        timing.displayDidSleep()
        precondition(timing.displayDidWake(at: start.addingTimeInterval(3)))
        precondition(timing.failedScans == 0 && timing.canAttempt)
        precondition(timing.scanMode.requiresStrictMatchAndBlink)
        print("PASS: an interrupted scan keeps its policy without counting as a failure")

        precondition(timing.recordFailure(autoRetry: true) == .retry)
        timing.displayDidSleep()
        precondition(timing.displayDidWake(at: start.addingTimeInterval(10)))
        precondition(timing.failedScans == 1 && timing.canAttempt)
        precondition(timing.scanMode.requiresStrictMatchAndBlink)
        precondition(timing.recordFailure(autoRetry: true) == .usePassword)
        print("PASS: one automatic retry preserves Strict and blink across sleep")

        timing.displayDidSleep()
        precondition(timing.displayDidWake(at: start.addingTimeInterval(120)))
        precondition(!timing.canAttempt && !timing.canScan(at: start.addingTimeInterval(120)))
        precondition(!timing.detectedInput(idle: 0, at: start.addingTimeInterval(121)))
        precondition(timing.recordFailure(autoRetry: true) == .usePassword && timing.failedScans == 2)
        print("PASS: sleep, wake, input and elapsed time cannot restart a third scan")

        timing.endLock()
        timing.beginLock(at: start.addingTimeInterval(130))
        precondition(timing.canAttempt && timing.failedScans == 0)
        precondition(!timing.scanMode.requiresStrictMatchAndBlink)
        precondition(timing.recordFailure(autoRetry: false) == .waitForInput)
        precondition(timing.detectedInput(idle: 0.1, at: start.addingTimeInterval(140)))
        precondition(timing.recordFailure(autoRetry: false) == .usePassword)
        print("PASS: a new lock resets the limit and disabling automatic retry allows a manual second attempt")
    }

    private static func checkSetupPolicy() {
        let now = Date(timeIntervalSinceReferenceDate: 100)
        precondition(FaceScanMode.setup(scanOnLock: true).requiresStrictMatchAndBlink)
        precondition(FaceScanMode.lockScreen(graceEnd: now).requiresStrictMatchAndBlink)
        precondition(!FaceScanMode.setup(scanOnLock: false).requiresStrictMatchAndBlink)
        precondition(!FaceScanMode.lockScreen(graceEnd: nil).requiresStrictMatchAndBlink)
        precondition(!FaceScanMode.standard.requiresStrictMatchAndBlink)
        print("PASS: setup mirrors the initial lock scan without changing ordinary scans")

        var timing = LockScreenScanTiming()
        timing.beginLock(at: now, scanImmediately: true)
        precondition(timing.takeLockScan(isLocked: true, displayAwake: true))
        let ended = now.addingTimeInterval(6)
        let poll = ended.addingTimeInterval(0.25)
        precondition(!timing.detectedInput(idle: 0.5, at: poll, after: ended))
        precondition(!timing.detectedInput(idle: 0.25, at: poll, after: ended))
        precondition(timing.detectedInput(idle: 0.1, at: poll, after: ended))
        print("PASS: only input after the scan ends can trigger another scan")
    }

    private static func checkImmediateCamera() {
        let now = Date(timeIntervalSinceReferenceDate: 100)
        var timing = LockScreenScanTiming()
        timing.beginLock(at: now)
        precondition(!timing.takeLockScan(isLocked: true, displayAwake: true))
        timing.beginLock(at: now, scanImmediately: true)
        precondition(timing.takeLockScan(isLocked: true, displayAwake: true))
        precondition(!timing.takeLockScan(isLocked: true, displayAwake: true))
        precondition(timing.lockGraceEnd == now.addingTimeInterval(1))
        precondition(!timing.canScan(at: now))
        print("PASS: opt-in starts the camera once without input and keeps the match grace period")

        timing.beginLock(at: now, scanImmediately: true)
        precondition(!timing.takeLockScan(isLocked: false, displayAwake: true))
        precondition(timing.takeLockScan(isLocked: true, displayAwake: true))
        timing.beginLock(at: now, scanImmediately: true)
        timing.endLock()
        precondition(!timing.takeLockScan(isLocked: true, displayAwake: true))
        print("PASS: a late lock flag is retried and unlocking cancels the pending request")

        timing.beginLock(at: now, scanImmediately: true)
        precondition(!timing.takeLockScan(isLocked: true, displayAwake: false))
        precondition(!timing.takeLockScan(isLocked: true, displayAwake: true))
        timing.beginLock(at: now, scanImmediately: true)
        timing.displayDidSleep()
        precondition(!timing.pendingLockScan)
        timing.beginLock(at: now, scanImmediately: true)
        precondition(!timing.pendingLockScan)
        precondition(timing.displayDidWake(at: now.addingTimeInterval(3)))
        print("PASS: sleep suppresses lock capture and preserves normal wake detection")
    }

    private static func checkFaceMatchProgress() {
        func progress(_ frames: [FaceMatchProgress.Frame]) -> FaceMatchProgress {
            var result = FaceMatchProgress()
            for frame in frames { result.record(frame) }
            return result
        }

        precondition(!progress([.unusable, .unusable, .unusable, .unusable]).hasConsistentMismatch)
        precondition(!progress([.rejected, .rejected, .unusable, .rejected, .rejected]).hasConsistentMismatch)
        precondition(progress([.rejected, .rejected, .rejected, .rejected]).hasConsistentMismatch)
        precondition(!progress([.rejected, .rejected, .rejected, .rejected, .matched]).hasConsistentMismatch)
        print("PASS: only a consistent negative result with no matching frame reports a mismatch")

        precondition(progress([.matched, .matched, .matched, .matched]).matchingFrames == FaceMatchProgress.requiredFrames)
        precondition(progress([.matched, .matched, .rejected, .matched, .matched]).matchingFrames == 2)
        precondition(progress([.matched, .matched, .unusable, .matched]).matchingFrames == 1)
        print("PASS: rejected and unusable frames break the consecutive matching streak")
    }

    private static func checkStrictFaceComparison() {
        func classify(_ distances: [Float?], threshold: Float = 0.4) -> FaceMatchProgress.Frame {
            FaceMatchProgress.classify(distances: distances, threshold: threshold, comparison: .majority)
        }

        precondition(classify([0.2, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]) == .rejected)
        precondition(classify([0.2, 0.2, 0.3, 0.4, 0.5, 0.5, 0.5, 0.5]) == .rejected)
        precondition(classify([0.2, 0.2, 0.3, 0.4, 0.4, 0.5, 0.5, 0.5]) == .matched)
        print("PASS: strict comparison requires a majority of the enrolled samples")

        precondition(classify([0.1, 0.1, 0.1]) == .unusable)
        precondition(classify([0.1, 0.1, 0.1, 0.1, 0.1, 0.1, nil, 0.1]) == .unusable)
        precondition(classify([0.1, 0.1, 0.1, 0.1, 0.1, .nan, 0.1, 0.1]) == .unusable)
        precondition(classify([0.1, 0.1, 0.1, 0.1, 0.1, -0.1, 0.1, 0.1]) == .unusable)
        precondition(classify([0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1], threshold: .infinity) == .unusable)
        print("PASS: strict comparison refuses incomplete or invalid enrollment evidence")
    }
}
