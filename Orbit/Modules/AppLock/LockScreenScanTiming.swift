import Foundation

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

    mutating func beginLock(at time: Date) {
        lockedAt = time
        firstUnlockedSample = nil
        lastInputAt = .distantPast
    }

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
        time.timeIntervalSince(lockedAt) > Self.lockGrace
    }

    mutating func displayDidSleep() {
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
        displayWokeAt = nil
    }

    /// Track the estimated event time, so a late timer tick can still see a recent input once.
    mutating func detectedInput(idle: TimeInterval, at time: Date) -> Bool {
        guard idle.isFinite, idle >= 0 else { return false }
        let inputAt = time.addingTimeInterval(-idle)
        guard inputAt.timeIntervalSince(lastInputAt) > Self.inputTimeTolerance else { return false }
        lastInputAt = inputAt
        return idle <= Self.inputMaxAge && canScan(at: inputAt)
    }
}
