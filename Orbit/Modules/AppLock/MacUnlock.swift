import AppKit
import IOKit
import IOKit.pwr_mgt
import LocalAuthentication
import OpenDirectory
import Security
import SwiftUI

extension Pref {
    /// Unlock the Mac's lock screen with your face (Glance-style: Orbit types your login password).
    static let macUnlockEnabled = "macunlock.enabled"
    static let macUnlockScanOnLock = "macunlock.scanOnLock"
}

/// Face unlock for the lock screen. macOS only takes a password, Touch ID, an Apple Watch or a smart
/// card there, so — like Glance — Orbit keeps your login password in this Mac's Keychain and types
/// it for you once your face matches.
///
/// By default it waits for input or display wake. An optional scan starts on lock.
@MainActor @Observable
final class MacUnlock {
    static let shared = MacUnlock()

    private(set) var enabled = Pref.defaults.bool(forKey: Pref.macUnlockEnabled)
    private(set) var hasPassword = PasswordVault.exists
    private(set) var setupTestMessage: String?
    private(set) var setupTestRunning = false
    // Cancelling a test cannot dismiss an in-flight system Keychain dialog.
    private var checkingKeychain = false
    var setupBusy: Bool { setupTestRunning || checkingKeychain }

    @ObservationIgnored private var observers: [Any] = []
    @ObservationIgnored private var matcher: FaceMatcher?
    @ObservationIgnored private var poll: Timer?
    @ObservationIgnored private var timing = LockScreenScanTiming()
    @ObservationIgnored private var wakeRetry: Task<Void, Never>?
    @ObservationIgnored private var lastScanEnded = Date.distantPast
    @ObservationIgnored private var displayAssertion: IOPMAssertionID?
    @ObservationIgnored private var submittedFaceMatch = false
    @ObservationIgnored private var scanRetry: Task<Void, Never>?
    @ObservationIgnored private var idleService: io_service_t = IO_OBJECT_NULL
    @ObservationIgnored private var setupTestTask: Task<Void, Never>?
    @ObservationIgnored private var setupMatcher: FaceMatcher?

    func start() {
        let center = DistributedNotificationCenter.default()
        observers.append(center.addObserver(forName: .init("com.apple.screenIsLocked"), object: nil, queue: .main) { _ in
            MainActor.assumeIsolated { MacUnlock.shared.didLock() }
        })
        observers.append(center.addObserver(forName: .init("com.apple.screenIsUnlocked"), object: nil, queue: .main) { _ in
            MainActor.assumeIsolated { MacUnlock.shared.didUnlock() }
        })
        for name in [NSWorkspace.screensDidSleepNotification, NSWorkspace.willSleepNotification] {
            observers.append(NSWorkspace.shared.notificationCenter.addObserver(forName: name, object: nil, queue: .main) { _ in
                MainActor.assumeIsolated { MacUnlock.shared.displayDidSleep() }
            })
        }
        for name in [NSWorkspace.screensDidWakeNotification, NSWorkspace.didWakeNotification] {
            observers.append(NSWorkspace.shared.notificationCenter.addObserver(forName: name, object: nil, queue: .main) { _ in
                MainActor.assumeIsolated { MacUnlock.shared.displayMayHaveWoken() }
            })
        }
        observers.append(center.addObserver(forName: .init("com.apple.screensaver.didstop"), object: nil, queue: .main) { _ in
            MainActor.assumeIsolated { MacUnlock.shared.woke() }
        })
        // Read the face now, while the Mac is unlocked: its file may not open once it's locked.
        if enabled {
            let faces = FaceStore.load().count
            AppLockLog.write("lock screen unlock: \(notReadyReason ?? "ready"), \(faces) face samples read")
        }
        AuthPromptUnlock.shared.start()
    }

    /// The saved login password as bytes, for a prompt Orbit fills in; the caller zeroes them.
    func passwordBytes() -> [UInt8]? {
        PasswordVault.readData().map { [UInt8]($0) }
    }

    // MARK: Setup

    /// The lock screen and macOS's password prompts each use the face only if switched on; they
    /// share the saved login password, which stays only while one of them is on.
    enum Use { case lockScreen, prompts }

    /// Checks the password against your account and saves it, then switches `use` on (none: just a
    /// new password). Returns an error to show, or nil.
    func save(password: String, turningOn use: Use?) async -> String? {
        guard await Self.confirmOwner("Use your face in place of your password".loc) else { return "Cancelled".loc }
        guard Self.isLoginPassword(password) else { return "That isn’t your login password.".loc }
        guard PasswordVault.save(password) else { return "Couldn’t save it to the Keychain.".loc }
        finishSetupTest()
        hasPassword = true
        if let use { setUse(use, on: true) }
        return nil
    }

    /// Switches one use on or off. On needs the saved password; off forgets the password once
    /// neither uses it.
    func setUse(_ use: Use, on: Bool) {
        finishSetupTest()
        switch use {
        case .lockScreen:
            enabled = on && hasPassword
            Pref.defaults.set(enabled, forKey: Pref.macUnlockEnabled)
            if enabled { _ = FaceStore.load() } else { stopWatching() }
        case .prompts:
            AuthPromptUnlock.shared.setEnabled(on && hasPassword)
        }
        if !enabled, !AuthPromptUnlock.shared.enabled { forgetPassword() }
    }

    private func forgetPassword() {
        PasswordVault.delete()
        hasPassword = false
    }

    /// With lock-screen unlock off, the check only needs the camera and the enrolled face.
    func testSetup() {
        guard !Self.screenLocked, !setupBusy, !AuthPromptUnlock.shared.busy,
              FaceEnrollment.shared.state != .running else { return }
        guard FaceStore.isEnrolled else { setupTestMessage = "Set up your face above first."; return }
        let checkLogin = enabled
        setupTestRunning = true
        setupTestMessage = "Checking camera access…"
        setupTestTask = Task {
            let allowed = await FaceScanner.requestAccess()
            guard !Task.isCancelled else { return }
            guard !Self.screenLocked else { finishSetupTest(); return }
            guard allowed else {
                finishSetupTest("Allow Orbit to use the camera in System Settings › Privacy & Security › Camera.")
                if FaceScanner.denied { FaceUnlock.openCameraSettings() }
                return
            }
            if checkLogin, !(await checkLoginAccess()) { return }
            guard !Task.isCancelled else { return }
            guard !Self.screenLocked else { finishSetupTest(); return }
            startSetupScan(checkedLogin: checkLogin)
        }
    }

    private func startSetupScan(checkedLogin: Bool) {
        setupTestMessage = "Look at the camera"
        let matcher = FaceMatcher { [weak self] event in
            self?.handleSetupTest(event, checkedLogin: checkedLogin)
        }
        let immediate = checkedLogin && Pref.defaults.bool(forKey: Pref.macUnlockScanOnLock)
        guard matcher.start(timeout: 6, mode: .setup(scanOnLock: immediate)) else {
            finishSetupTest("Orbit couldn’t start the face check. Check the camera and your saved face.")
            return
        }
        setupMatcher = matcher
    }

    private func checkLoginAccess() async -> Bool {
        guard hasPassword else {
            finishSetupTest("Save your login password to test lock screen setup.")
            return false
        }
        guard AXIsProcessTrusted() else {
            finishSetupTest("Needs Accessibility to type the password.")
            Permissions.shared.requestAccessibility()
            return false
        }
        setupTestMessage = "Checking Keychain access. If macOS asks, choose Always Allow for Orbit."
        checkingKeychain = true
        defer { checkingKeychain = false }
        let readable = await Task.detached {
            PasswordVault.canRead(allowInteraction: true) && PasswordVault.canRead(allowInteraction: false)
        }.value
        guard !Task.isCancelled else { return false }
        if !readable {
            finishSetupTest("Orbit couldn’t read your saved password without asking. Run the test again and choose Always Allow if prompted.")
        }
        return readable
    }

    func finishSetupTest(_ message: String? = nil) {
        setupTestTask?.cancel()
        setupTestTask = nil
        setupMatcher?.stop()
        setupMatcher = nil
        setupTestRunning = false
        setupTestMessage = message
    }

    private func handleSetupTest(_ event: FaceMatcher.Event, checkedLogin: Bool) {
        guard !Self.screenLocked else { finishSetupTest(); return }
        switch event {
        case .noFace, .progress: setupTestMessage = "Look at the camera"
        case .tooFar: setupTestMessage = "Come a little closer"
        case .blink: setupTestMessage = "Blink once"
        case .matched:
            finishSetupTest(checkedLogin ? "Face matched. Camera and Keychain are ready for the lock screen."
                                         : "Face matched. Lock screen unlock is off.")
            AppLockLog.write("lock screen setup: face matched")
        case .notMatched:
            finishSetupTest("Face does not match.")
            AppLockLog.write("lock screen setup: face did not match")
        case .failed:
            finishSetupTest("Face not recognized")
            AppLockLog.write("lock screen setup: face not recognized")
        }
    }

    // MARK: At the lock screen

    private static var screenLocked: Bool {
        guard let session = CGSessionCopyCurrentDictionary() as? [String: Any] else { return false }
        return (session["CGSSessionScreenIsLocked"] as? Bool) == true
    }

    /// Evaluated at each lock and before opening the camera.
    private var notReadyReason: String? {
        if !enabled { return "switched off" }
        if !hasPassword { return "no saved password" }
        if !FaceStore.isEnrolled { return "no face set up" }
        if FaceStore.lockScreenSamples.isEmpty { return "face not loaded before locking" }
        if !FaceScanner.authorized { return "no camera permission" }
        if !AXIsProcessTrusted() { return "no Accessibility permission" }
        return nil
    }

    private func didLock() {
        finishSetupTest()
        guard poll == nil else { return }
        scanRetry?.cancel()
        let time = Date()
        let justWoke = timing.hasRecentDisplayWake(at: time)
        if !justWoke {
            wakeRetry?.cancel()
            wakeRetry = nil
        }
        startWatching(lockedAt: time)
        if timing.pendingLockScan || justWoke { reached() }
    }

    private func startWatching(lockedAt time: Date) {
        if let reason = notReadyReason {
            AppLockLog.write("lock screen: locked, not watching (\(reason))")
            return
        }
        AppLockLog.write("lock screen: locked, watching for you")
        timing.beginLock(at: time, scanImmediately: Pref.defaults.bool(forKey: Pref.macUnlockScanOnLock))
        submittedFaceMatch = false
        // Watch for someone reaching for the Mac: input makes the idle time drop back to ~0.
        if idleService == IO_OBJECT_NULL {
            idleService = IOServiceGetMatchingService(kIOMainPortDefault, IOServiceMatching("IOHIDSystem"))
        }
        poll?.invalidate()
        let t = Timer(timeInterval: 0.2, repeats: true) { _ in MainActor.assumeIsolated { MacUnlock.shared.checkInput() } }
        RunLoop.main.add(t, forMode: .common)
        poll = t
    }

    private func checkInput() {
        let isLocked = Self.screenLocked
        if timing.shouldStopWatching(isLocked: isLocked, at: Date()) {
            AppLockLog.write("lock screen: stopped watching after the session reported unlocked")
            didUnlock()
            return
        }
        guard isLocked, !submittedFaceMatch, timing.canAttempt else { return }
        let time = Date()
        if displayIsAsleep {
            if matcher != nil || scanRetry != nil { displayDidSleep() } else { timing.displayDidSleep() }
            return
        }
        guard matcher == nil, scanRetry == nil else { return }
        if timing.displayDidWake(at: time) {
            woke()
            return
        }
        if timing.pendingLockScan {
            reached()
            return
        }
        let hardwareIdle = hardwareIdleTime()
        // The Quartz HID source can stay stale even when IOHIDSystem sees local input.
        let idle = hardwareIdle ?? CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: CGEventType(rawValue: ~0)!)
        if timing.detectedInput(idle: idle, at: Date(), after: lastScanEnded) {
            AppLockLog.write("lock screen: input detected (\(hardwareIdle == nil ? "session" : "HID idle"))")
            reached()
        }
    }

    private var displayIsAsleep: Bool { CGDisplayIsAsleep(CGMainDisplayID()) != 0 }

    // Only suppress idle display sleep during a scan and the brief gap between attempts.
    // The OS timeout is a backstop if Orbit's main actor stalls.
    private func holdDisplay() {
        guard displayAssertion == nil else { return }
        var id: IOPMAssertionID = 0
        let result = IOPMAssertionCreateWithDescription(
            kIOPMAssertionTypePreventUserIdleDisplaySleep as CFString,
            "Orbit Face Unlock" as CFString, nil, nil, nil, 16,
            kIOPMAssertionTimeoutActionTurnOff as CFString, &id)
        if result == kIOReturnSuccess { displayAssertion = id }
        else { AppLockLog.write("lock screen: could not prevent idle display sleep") }
    }

    private func releaseDisplay() {
        guard let id = displayAssertion else { return }
        IOPMAssertionRelease(id)
        displayAssertion = nil
    }

    private func displayDidSleep() {
        timing.displayDidSleep()
        submittedFaceMatch = false
        wakeRetry?.cancel()
        scanRetry?.cancel()
        scanRetry = nil
        releaseDisplay()
        finishSetupTest()
        if matcher != nil {
            end()
            NotchHUD.shared.collapse()
        }
    }

    private func displayMayHaveWoken() {
        guard !displayIsAsleep else { return }
        _ = timing.displayDidWake(at: Date())
        woke()
    }

    private func hardwareIdleTime() -> TimeInterval? {
        guard idleService != IO_OBJECT_NULL,
              let value = IORegistryEntryCreateCFProperty(idleService, "HIDIdleTime" as CFString, nil, 0)?.takeRetainedValue() as? NSNumber else { return nil }
        let nanoseconds = value.doubleValue
        return nanoseconds.isFinite && nanoseconds >= 0 ? nanoseconds / 1_000_000_000 : nil
    }

    /// Right after a wake the session can still report "unlocked" for a moment (and a lock done
    /// while asleep is only noticed now), so look again shortly after.
    private func woke() {
        guard enabled, poll == nil || timing.canAttempt else { return }
        AppLockLog.write("lock screen: woke (locked: \(Self.screenLocked))")
        wakeRetry?.cancel()
        let clock = ContinuousClock()
        let wokeAt = clock.now
        wakeRetry = Task { [weak self] in
            for delay in LockScreenScanTiming.wakeRetryDelays {
                try? await clock.sleep(until: wokeAt.advanced(by: .seconds(delay)))
                guard !Task.isCancelled, let self, !submittedFaceMatch, matcher == nil else { return }
                scanAfterWake()
            }
        }
        scanAfterWake()
    }

    /// Wake can precede the lock notification. Establish the session before choosing a policy.
    private func scanAfterWake() {
        guard Self.screenLocked, !displayIsAsleep else { return }
        if poll == nil {
            startWatching(lockedAt: Date())
        }
        reached()
    }

    /// Called on lock, fresh input or display wake. Only a confirmed lock can start capture.
    private func reached() {
        // Once the face matched, the lock screen takes a moment to go: that's not a new try.
        guard poll != nil, timing.canAttempt, matcher == nil, scanRetry == nil, !submittedFaceMatch else { return }
        let locked = Self.screenLocked
        let awake = !displayIsAsleep
        let onLock = timing.takeLockScan(isLocked: locked, displayAwake: awake)
        guard locked, awake else { return }
        if let reason = notReadyReason {
            AppLockLog.write("lock screen: scan unavailable (\(reason))")
            return
        }
        // A confirmed display wake can arrive before the lock notification.
        let time = Date()
        guard onLock || timing.hasRecentDisplayWake(at: time) || timing.canScan(at: time) else { return }
        let m = FaceMatcher { event in MainActor.assumeIsolated { MacUnlock.shared.handle(event) } }
        let start = ContinuousClock.now
        if onLock {
            wakeRetry?.cancel()
            AppLockLog.write("lock screen: starting camera on lock")
        }
        guard m.start(timeout: 6, mode: timing.scanMode) else {
            AppLockLog.write("lock screen: the face check didn't start")
            return
        }
        guard Self.screenLocked, !displayIsAsleep else { m.stop(); return }
        wakeRetry?.cancel()
        holdDisplay()
        matcher = m
        // The scan shows in the notch over the lock screen, the way Face ID shows it on an iPhone.
        let hud = NotchHUD.shared
        hud.show(on: Self.notchScreen, label: "Look at the camera".loc, compact: true)
        hud.liftOverLockScreen()
        AppLockLog.write("lock screen: looking for your face (prepared in \(start.duration(to: .now)))")
    }

    private static var notchScreen: NSScreen? { NSScreen.screens.first { $0.safeAreaInsets.top > 0 } ?? NSScreen.main }

    private func handle(_ event: FaceMatcher.Event) {
        let hud = NotchHUD.shared
        switch event {
        case .progress(let p):
            hud.setProgress(p)
            if p < 1 { hud.setLabel("Look at the camera".loc) }
        case .noFace:
            hud.setProgress(0)
            hud.setLabel("Look at the camera".loc)
        case .blink: hud.setLabel("Blink once".loc)
        case .tooFar:
            hud.setProgress(0)
            hud.setLabel("Come a little closer".loc)
        case .matched:
            end()
            guard Self.screenLocked, !displayIsAsleep, enabled else { return }
            guard let password = PasswordVault.readWithoutInteraction() else {
                hud.failed(label: "Use your password".loc, buttons: false)
                hud.collapse(after: 1.4)
                AppLockLog.write("lock screen: face matched, but the saved password couldn't be read")
                return
            }
            guard Self.screenLocked, !displayIsAsleep, enabled else { return }
            hud.matched(label: "Unlocking…".loc, collapseAfter: 1.5)
            submittedFaceMatch = true
            let lock = timing.lockedAt
            let stillLocked = { [weak self] in
                guard let self else { return false }
                return self.submittedFaceMatch && self.timing.lockedAt == lock && Self.screenLocked && !self.displayIsAsleep
            }
            let delay = KeyTyper.type(password, whileLocked: stillLocked)
            AppLockLog.write("lock screen: face matched, starting password submission")
            // Still locked a moment later (the field ate the first Return while waking): once more.
            DispatchQueue.main.asyncAfter(deadline: .now() + delay + 1.2) {
                guard stillLocked() else { return }
                AppLockLog.write("lock screen: still locked after typing; pressing Return again")
                KeyTyper.pressReturn()
            }
        case .notMatched, .failed:
            guard Self.screenLocked, !displayIsAsleep, enabled else {
                end()
                hud.collapse()
                return
            }
            let autoRetry = Pref.defaults.object(forKey: Pref.appLockAutoRetry) as? Bool ?? true
            let next = timing.recordFailure(autoRetry: autoRetry)
            end(keepDisplay: next == .retry)
            let reason = event == .notMatched ? "Face does not match." : "Face not recognized"
            let label: String
            switch next {
            case .usePassword:
                wakeRetry?.cancel()
                label = "Two attempts failed. Use your password."
            case .waitForInput:
                label = reason
            case .retry:
                label = event == .notMatched ? "Face does not match. Trying again…" : "Face not recognized. Trying again…"
                scanRetry = Task { [weak self] in
                    do { try await Task.sleep(for: .milliseconds(800)) } catch { return }
                    guard let self, !Task.isCancelled else { return }
                    scanRetry = nil
                    reached()
                    if matcher == nil { releaseDisplay() }
                }
            }
            AppLockLog.write("lock screen: attempt \(timing.failedScans)/2, \(reason) \(next)")
            hud.failed(label: label.loc, buttons: false)
            hud.collapse(after: next == .usePassword ? 3 : 1.2)
        }
    }

    private func end(keepDisplay: Bool = false) {
        if !keepDisplay { releaseDisplay() }
        matcher?.stop()
        matcher = nil
        lastScanEnded = Date()
    }

    private func didUnlock() {
        let scanning = matcher != nil
        // macOS reports the unlock, but doesn't say which authentication method succeeded.
        AppLockLog.write(submittedFaceMatch ? "lock screen: unlocked after a face match" : "lock screen: unlocked")
        stopWatching()
        NotchHUD.shared.lowerFromLockScreen()
        if scanning || NotchHUD.shared.isShowing { NotchHUD.shared.collapse() }
    }

    private func stopWatching() {
        timing.endLock()
        wakeRetry?.cancel()
        wakeRetry = nil
        scanRetry?.cancel()
        scanRetry = nil
        poll?.invalidate()
        poll = nil
        if idleService != IO_OBJECT_NULL {
            IOObjectRelease(idleService)
            idleService = IO_OBJECT_NULL
        }
        end()
        submittedFaceMatch = false
    }

    // MARK: Checks

    private static func confirmOwner(_ reason: String) async -> Bool {
        let context = LAContext()
        return (try? await context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason)) == true
    }

    /// Asks Directory Services whether this is the current user's login password.
    private static func isLoginPassword(_ password: String) -> Bool {
        guard !password.isEmpty,
              let node = try? ODNode(session: ODSession.default(), type: ODNodeType(kODNodeTypeAuthentication)),
              let record = try? node.record(withRecordType: kODRecordTypeUsers, name: NSUserName(), attributes: nil) else { return false }
        return (try? record.verifyPassword(password)) != nil
    }
}

/// The login password, in this Mac's Keychain only: never synced, never in a backup another Mac can open.
private enum PasswordVault {
    private static let service = "com.lyu.orbit.macunlock"

    private static var query: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword,
         kSecAttrService as String: service,
         kSecAttrAccount as String: NSUserName()]
    }

    static var exists: Bool {
        var q = query
        q[kSecReturnAttributes as String] = true
        return SecItemCopyMatching(q as CFDictionary, nil) == errSecSuccess
    }

    static func save(_ password: String) -> Bool {
        delete()
        var item = query
        item[kSecValueData as String] = Data(password.utf8)
        // Readable while the screen is locked (that's when it's needed), but only on this Mac.
        item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        item[kSecAttrSynchronizable as String] = false
        item[kSecAttrLabel as String] = "Orbit — Mac unlock"
        return SecItemAdd(item as CFDictionary, nil) == errSecSuccess
    }

    static func readData(allowInteraction: Bool = true) -> Data? {
        var q = query
        q[kSecReturnData as String] = true
        if !allowInteraction {
            let context = LAContext()
            context.interactionNotAllowed = true
            q[kSecUseAuthenticationContext as String] = context
        }
        var out: CFTypeRef?
        guard SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess, let data = out as? Data else { return nil }
        return data
    }

    static func canRead(allowInteraction: Bool) -> Bool {
        guard var data = readData(allowInteraction: allowInteraction) else { return false }
        defer { data.resetBytes(in: data.startIndex..<data.endIndex) }
        return !data.isEmpty
    }

    static func readWithoutInteraction() -> String? {
        guard var data = readData(allowInteraction: false) else { return nil }
        defer { data.resetBytes(in: data.startIndex..<data.endIndex) }
        return String(data: data, encoding: .utf8)
    }

    static func delete() {
        SecItemDelete(query as CFDictionary)
    }
}

/// Types text into whatever has keyboard focus — here, the lock screen's password field.
private enum KeyTyper {
    /// Returns how long the typing takes.
    @discardableResult
    static func type(_ text: String, whileLocked: @escaping () -> Bool) -> TimeInterval {
        let source = CGEventSource(stateID: .hidSystemState)
        // A tap of Shift first wakes the password field without typing anything into it.
        post(source, key: 56, down: true)
        post(source, key: 56, down: false)
        var delay: TimeInterval = 0.12
        for ch in text {
            let units = Array(String(ch).utf16)
            DispatchQueue.main.asyncAfter(deadline: .now() + delay) {
                guard whileLocked() else { return }
                for down in [true, false] {
                    let e = CGEvent(keyboardEventSource: source, virtualKey: 0, keyDown: down)
                    e?.keyboardSetUnicodeString(stringLength: units.count, unicodeString: units)
                    e?.post(tap: .cghidEventTap)
                }
            }
            delay += 0.012
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + delay + 0.05) {
            guard whileLocked() else { return }
            pressReturn()
        }
        return delay + 0.05
    }

    static func pressReturn() {
        let source = CGEventSource(stateID: .hidSystemState)
        post(source, key: 36, down: true)
        post(source, key: 36, down: false)
    }

    private static func post(_ source: CGEventSource?, key: CGKeyCode, down: Bool) {
        CGEvent(keyboardEventSource: source, virtualKey: key, keyDown: down)?.post(tap: .cghidEventTap)
    }
}

/// The "Unlock your Mac" group on the Face Unlock page.
struct MacUnlockSection: View {
    private var unlock: MacUnlock { .shared }
    @AppStorage(Pref.macUnlockScanOnLock) private var scanOnLock = false
    /// Which switch the password field is for (nil: changing the password).
    @State private var asking: MacUnlock.Use??
    @State private var password = ""
    @State private var error: String?
    @State private var working = false

    var body: some View {
        SettingsGroup(title: "Unlock your Mac", footer: "Orbit types your login password when your face matches. By default it waits for a key, trackpad input or display wake.") {
            SettingsRow(title: "Face unlock for the lock screen", subtitle: status, symbol: "lock.open.display") {
                Toggle("", isOn: Binding(get: { unlock.enabled }, set: { switchUse(.lockScreen, on: $0) }))
                .toggleStyle(.switch).labelsHidden()
            }
            RowDivider()
            SettingsRow(title: "Start camera on lock", subtitle: "Start scanning when the screen locks. Both attempts require Strict matching and a blink. Staying in view can unlock your Mac again.", symbol: "camera") {
                Toggle("", isOn: $scanOnLock).toggleStyle(.switch).labelsHidden().disabled(!unlock.enabled)
            }
            RowDivider()
            SettingsRow(title: "Test before locking",
                        subtitle: unlock.setupTestMessage ?? setupHint,
                        symbol: "checkmark.shield") {
                if unlock.setupTestRunning {
                    Button("Cancel") { unlock.finishSetupTest() }.buttonStyle(PillButtonStyle(prominent: false))
                } else {
                    Button("Test Setup") { unlock.testSetup() }
                        .buttonStyle(PillButtonStyle(prominent: true))
                        .disabled(working || asking != nil || unlock.setupBusy || prompts.busy || FaceEnrollment.shared.state == .running)
                }
            }
            if asking != nil {
                RowDivider()
                HStack(spacing: 10) {
                    SecureField("Mac login password".loc, text: $password)
                        .textFieldStyle(.roundedBorder)
                        .frame(maxWidth: 260)
                        .onSubmit(save)
                    Button("Save", action: save)
                        .buttonStyle(PillButtonStyle(prominent: true))
                        .disabled(password.isEmpty || working)
                    Button("Cancel") { asking = nil; password = ""; error = nil }
                        .buttonStyle(PillButtonStyle(prominent: false))
                    if working { ProgressView().controlSize(.small) }
                    Spacer()
                }
                .padding(.horizontal, 16).padding(.vertical, 10)
                if let error {
                    Text(error).font(.orbitCaption).foregroundStyle(Palette.accent)
                        .padding(.horizontal, 16).padding(.bottom, 10)
                }
            }
            if unlock.hasPassword, asking == nil {
                RowDivider()
                SettingsRow(title: "Login password", subtitle: "Saved in this Mac’s Keychain only.", symbol: "key") {
                    Button("Change…") { withAnimation(.spring(duration: 0.3)) { asking = .some(nil) } }
                        .buttonStyle(PillButtonStyle(prominent: false))
                }
            }
        }
        .animation(.spring(duration: 0.3), value: asking != nil)
        .animation(.spring(duration: 0.3), value: unlock.enabled)
        .onDisappear { unlock.finishSetupTest() }
        .onChange(of: scanOnLock) { unlock.finishSetupTest() }
        .onChange(of: FaceEnrollment.shared.state) { unlock.finishSetupTest() }
        .onChange(of: FaceEnrollment.shared.enrolled) { unlock.finishSetupTest() }

        SettingsGroup(footer: "When macOS asks for Touch ID or your password — System Settings, installers, apps — Orbit checks your face in the notch and fills the password in for you. Only Apple’s own password prompts, one try each; Touch ID and typing still work.") {
            SettingsRow(title: "Face for password prompts", subtitle: promptStatus, symbol: "touchid") {
                Toggle("", isOn: Binding(get: { prompts.enabled }, set: { switchUse(.prompts, on: $0) }))
                    .toggleStyle(.switch).labelsHidden()
            }
        }

        HStack(alignment: .top, spacing: 10) {
            Image(systemName: "exclamationmark.shield").font(.system(size: 13, weight: .semibold)).foregroundStyle(Palette.inkSecondary)
            Text("Your login password stays in this Mac’s Keychain and is only ever typed into the lock screen or Apple’s own password prompts. A good photo could fool face matching, so keep “Require a blink” on, and use this only on a Mac that’s yours alone.")
                .font(.orbitCaption).foregroundStyle(Palette.inkSecondary).fixedSize(horizontal: false, vertical: true)
        }
        .padding(.horizontal, Space.tight)
    }

    private var prompts: AuthPromptUnlock { .shared }

    private var setupHint: String {
        unlock.enabled ? "Check camera access, Keychain and face recognition while your Mac is unlocked."
                       : "Test face recognition before enabling lock screen unlock."
    }

    private var promptStatus: String {
        if !prompts.enabled { return "Off".loc }
        if !FaceStore.isEnrolled { return "Set up your face above first.".loc }
        if !AXIsProcessTrusted() { return "Needs Accessibility to type the password.".loc }
        return "On — look at the camera when macOS asks for your password.".loc
    }

    private var status: String {
        if !unlock.enabled { return "Off".loc }
        if !FaceStore.isEnrolled { return "Set up your face above first.".loc }
        if !AXIsProcessTrusted() { return "Needs Accessibility to type the password.".loc }
        if !FaceScanner.authorized { return "Test setup to allow camera access.".loc }
        return "On — look at the camera at the lock screen.".loc
    }

    /// Off is immediate; on asks for the login password first if none is saved.
    private func switchUse(_ use: MacUnlock.Use, on: Bool) {
        error = nil
        if on, !unlock.hasPassword {
            withAnimation(.spring(duration: 0.3)) { asking = .some(use) }
        } else {
            unlock.setUse(use, on: on)
            if !on, asking == .some(use) { asking = nil }
        }
    }

    private func save() {
        guard !password.isEmpty, !working else { return }
        working = true
        error = nil
        Task {
            let problem = await unlock.save(password: password, turningOn: asking ?? nil)
            working = false
            password = ""
            if let problem { error = problem } else { asking = nil }
        }
    }
}
