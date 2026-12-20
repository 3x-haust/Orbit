import Foundation

/// Setup checks the same policy as the initial lock scan, without using the lock-screen cache.
enum FaceScanMode {
    case standard
    case setup(scanOnLock: Bool)
    case lockScreen(graceEnd: Date?)

    var requiresStrictMatchAndBlink: Bool {
        switch self {
        case .standard: false
        case .setup(let scanOnLock): scanOnLock
        case .lockScreen(let graceEnd): graceEnd != nil
        }
    }
}

/// The lock notification can arrive before the window server reports the new lock state.
struct LockScreenScanTiming {
    private static let lockGrace: TimeInterval = 1
    private static let unlockedGrace: TimeInterval = 1.2
    static let wakeRetryDelays: [TimeInterval] = [0.15, 0.4, 1.2]
    private static let inputMaxAge: TimeInterval = 1.2
    private static let inputTimeTolerance: TimeInterval = 0.05
    private static let displayWakeWindow: TimeInterval = 2

    private(set) var lockedAt = Date.distantPast
    private var firstUnlockedSample: Date?
    private var lastInputAt = Date.distantPast
    private var displayWasAsleep = false
    private var displayWokeAt: Date?
    private(set) var pendingLockScan = false
    private(set) var failedScans = 0
    private var immediatePolicy = false

    enum NextStep { case retry, waitForInput, usePassword }

    // The limit lasts until unlock, including across display sleep and wake.
    var canAttempt: Bool { failedScans < 2 }

    mutating func recordFailure(autoRetry: Bool) -> NextStep {
        guard canAttempt else { return .usePassword }
        failedScans += 1
        guard canAttempt else { return .usePassword }
        return autoRetry ? .retry : .waitForInput
    }

    // Retrying or waking must never lower the original matching requirements.
    var scanMode: FaceScanMode {
        .lockScreen(graceEnd: immediatePolicy ? lockGraceEnd : nil)
    }

    mutating func beginLock(at time: Date, scanImmediately: Bool = false) {
        lockedAt = time
        failedScans = 0
        immediatePolicy = scanImmediately
        pendingLockScan = scanImmediately && !displayWasAsleep
        firstUnlockedSample = nil
        lastInputAt = .distantPast
    }

    /// The notification can precede the session flag. Keep the request for the next
    /// poll, but never carry it across sleep, an unlock, or another scan.
    mutating func takeLockScan(isLocked: Bool, displayAwake: Bool) -> Bool {
        guard pendingLockScan, canAttempt else { return false }
        if !displayAwake { pendingLockScan = false; return false }
        guard isLocked else { return false }
        pendingLockScan = false
        return true
    }

    var lockGraceEnd: Date { lockedAt.addingTimeInterval(Self.lockGrace) }

    mutating func shouldStopWatching(isLocked: Bool, at time: Date) -> Bool {
        if isLocked {
            firstUnlockedSample = nil
            return false
        }
        let first = firstUnlockedSample ?? time
        firstUnlockedSample = first
        return time.timeIntervalSince(first) >= Self.unlockedGrace
    }

    func canScan(at time: Date) -> Bool {
        canAttempt && time.timeIntervalSince(lockedAt) > Self.lockGrace
    }

    mutating func displayDidSleep() {
        pendingLockScan = false
        displayWasAsleep = true
        displayWokeAt = nil
    }

    /// Returns true once per observed sleep/wake cycle, including when the timer sees the change first.
    mutating func displayDidWake(at time: Date) -> Bool {
        guard displayWasAsleep else { return false }
        displayWasAsleep = false
        displayWokeAt = time
        return true
    }

    func hasRecentDisplayWake(at time: Date) -> Bool {
        guard let displayWokeAt else { return false }
        return (0...Self.displayWakeWindow).contains(time.timeIntervalSince(displayWokeAt))
    }

    mutating func endLock() {
        pendingLockScan = false
        displayWokeAt = nil
    }

    /// Track the estimated event time, so a late timer tick can still see a recent input once.
    mutating func detectedInput(idle: TimeInterval, at time: Date, after lastScan: Date = .distantPast) -> Bool {
        guard idle.isFinite, idle >= 0 else { return false }
        let inputAt = time.addingTimeInterval(-idle)
        guard inputAt.timeIntervalSince(lastInputAt) > Self.inputTimeTolerance else { return false }
        lastInputAt = inputAt
        // An input during a scan must not start another scan under different settings.
        return inputAt > lastScan && idle <= Self.inputMaxAge && canScan(at: inputAt)
    }
}
