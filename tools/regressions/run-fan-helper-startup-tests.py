#!/usr/bin/env python3
"""Run production helper recovery with isolated service/XPC stand-ins, without launching Orbit."""
import pathlib
import subprocess
import sys
import tempfile

root = pathlib.Path(__file__).resolve().parents[2]
source = (root / "Orbit/Modules/Fans/FanControl.swift").read_text()
config = (root / "Orbit/Modules/Fans/FanHelperProtocol.swift").read_text()
driving = source[source.index("    private func send(_ plan:"):source.index("    /// Closed-lid mode through the helper")]
startup = source[source.index("    func start() {"):source.index("    func installHelper() {")]
version = source[source.index("    func helperVersion() async"):source.index("    /// The helper for other privileged features")]
removal = source[source.index("    func removeHelper() {"):source.index("    /// Ring / launcher")]
sleep = source[source.index("    func setSleepDisabled(_ on: Bool) async -> Bool? {"):source.index("    /// Quit-only connection")]
connection = source[source.index("    final class Once<"):source.rindex("\n}")]
production = (startup + version + removal + driving + sleep + connection).replace("NSXPCConnection", "TestConnection").replace(
    "NSXPCInterface(with: FanHelperProtocol.self)", "0")
# Error constants are Foundation constants, not connection type names.
production = production.replace("TestConnectionInterrupted", "NSXPCConnectionInterrupted").replace(
    "TestConnectionCodeSigningRequirementFailure", "NSXPCConnectionCodeSigningRequirementFailure")

harness = r'''
import Foundation
let mode = CommandLine.arguments[1]
''' + config[config.index("enum FanHelper {"):] + r'''
protocol FanHelperProtocol {
    func version(reply: @escaping (Int) -> Void)
    func setFan(_ id: Int, rpm: Double, reply: @escaping (String?) -> Void)
    func setAutomatic(_ id: Int, reply: @escaping (String?) -> Void)
    func setSleepDisabled(_ on: Bool, reply: @escaping (String?) -> Void)
}
@MainActor enum Toast { static func show(_ text: String, symbol: String, detail: String) {} }
@MainActor final class BatteryManager {
    static let shared = BatteryManager()
    var connections = 0
    func connect() async { connections += 1 }
}
final class TestService {
    enum Status { case enabled, requiresApproval, notRegistered, notFound }
    static var state: Status = .enabled
    static var upgraded = false, registrations = 0, unregistrations = 0
    var status: Status { Self.state }
    func unregister() async throws {
        Self.unregistrations += 1
        if ["stale-enabled", "fan-error-race", "toggle-fail", "toggle-older", "toggle-older-retry", "toggle-silent", "toggle-relaunch"].contains(mode)
            || (["toggle-retry", "toggle-concurrent", "toggle-removal", "toggle-overlap"].contains(mode) && Self.unregistrations == 1) {
            throw NSError(domain: "test.unregister", code: 1)
        }
        Self.state = .notRegistered
    }
    func register() throws {
        Self.registrations += 1
        if ["stale-enabled", "fan-error-race", "toggle-fail", "toggle-older", "toggle-older-retry", "toggle-silent", "toggle-relaunch"].contains(mode)
            || (["toggle-retry", "toggle-concurrent", "toggle-removal", "toggle-overlap"].contains(mode) && Self.registrations == 1) {
            throw NSError(domain: "test.register", code: 2)
        }
        if Self.upgraded { throw NSError(domain: "test.already-registered", code: 12) }
        Self.upgraded = true
        Self.state = mode == "approval" ? .requiresApproval : .enabled
    }
}
final class TestProxy: FanHelperProtocol {
    static var probes = 0, sleeps = 0, silent = false, holdNext = false, healthy = false
    static var failOnce: Int?, held: (() -> Void)?
    static var manual: [Int] = [], automatic: [Int] = []
    func setFan(_ id: Int, rpm: Double, reply: @escaping (String?) -> Void) {
        precondition(TestService.upgraded, "manual command reached an old helper")
        Self.manual.append(id)
        reply(mode == "fan-refused" && id == 0 ? "refused" : nil)
    }
    func setAutomatic(_ id: Int, reply: @escaping (String?) -> Void) {
        Self.automatic.append(id)
        reply(nil)
    }
    func setSleepDisabled(_ on: Bool, reply: @escaping (String?) -> Void) { Self.sleeps += 1; reply(nil) }
    let error: (Error) -> Void
    init(_ error: @escaping (Error) -> Void) { self.error = error }
    func version(reply: @escaping (Int) -> Void) {
        Self.probes += 1
        if mode == "fan-stale" || (mode.hasPrefix("fan-") && mode != "fan-error-race" && !TestService.upgraded) {
            reply(4)
            return
        }
        if mode == "timeout" || (TestService.upgraded && mode == "silent-replacement") { return }
        if TestService.upgraded && mode == "older-replacement" { reply(3); return }
        if mode == "toggle-older" { reply(3); return }
        if Self.silent { return }
        if let code = Self.failOnce {
            Self.failOnce = nil
            error(NSError(domain: NSCocoaErrorDomain, code: code))
            return
        }
        if Self.healthy { reply(FanHelper.version); return }
        if Self.holdNext {
            // The test releases this probe's rejection after another toggle has finished recovery.
            Self.holdNext = false
            Self.held = { self.error(NSError(domain: NSCocoaErrorDomain, code: NSXPCConnectionInterrupted)) }
            return
        }
        // Launch probes 1-4 see version 3; the lid probe (5) is interrupted, then version 3 answers again.
        if mode == "toggle-older-retry" {
            if Self.probes == 5 { error(NSError(domain: NSCocoaErrorDomain, code: NSXPCConnectionInterrupted)) } else { reply(3) }
            return
        }
        if ["toggle-removal", "toggle-concurrent"].contains(mode) && !TestService.upgraded {
            // A slow rejection keeps closed-lid probes in flight: during removal, or both toggles at once.
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
                self.error(NSError(domain: NSCocoaErrorDomain, code: NSXPCConnectionInterrupted))
            }
            return
        }
        if TestService.upgraded || mode == "current" || (mode == "transient" && Self.probes > 1) {
            reply(FanHelper.version)
        } else if mode == "older" {
            reply(3)
        } else {
            error(NSError(domain: NSCocoaErrorDomain, code: NSXPCConnectionInterrupted))
        }
    }
}
final class TestConnection {
    enum Options { case privileged }
    static var invalidations = 0
    var remoteObjectInterface = 0
    var invalidationHandler: (() -> Void)?
    init(machServiceName: String, options: Options) {}
    func setCodeSigningRequirement(_ text: String) {}
    func resume() {}
    func invalidate() {
        Self.invalidations += 1
        // Deliver an old invalidation late, after replacement verification starts.
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { self.invalidationHandler?() }
    }
    func remoteObjectProxyWithErrorHandler(_ error: @escaping (Error) -> Void) -> Any { TestProxy(error) }
}
@MainActor final class FanControl {
    static let shared = FanControl()
    enum HelperState { case ready, needsApproval, off }
    enum Mode { case auto, fixed }
    var mode: Mode = .auto { didSet { apply() } }
    var manual: Set<Int> = []
    var fanSession = 0
    var target: Double?
    var helper: HelperState = .ready
    var lastError: String?
    let service = TestService()
    var connection: TestConnection?
    var upgrade: Task<Bool, Never>?
    var lidRecovery: Task<Bool, Never>?
    var lidRecoveryDone = false
    var lidGeneration = 0
    func apply() {
        fanSession += 1
        if mode == .auto { releaseAll() }
    }
    func requestFans() async { await send([(0, 3000), (1, 3000)], session: fanSession) }
''' + production + r'''
}
@main struct Tests {
    @MainActor static func main() async {
        let control = FanControl.shared
        control.start()
        if ["fan-upgrade", "fan-stale", "fan-cancel", "fan-refused"].contains(mode) {
            control.mode = .fixed
            if mode == "fan-cancel" {
                Task { @MainActor in control.mode = .auto }
            }
            await control.requestFans()
            await Task.yield()
            switch mode {
            case "fan-upgrade":
                guard TestService.registrations == 1, TestProxy.manual == [0, 1] else {
                    fatalError("manual control did not wait for the updated helper")
                }
            case "fan-refused":
                guard control.mode == .auto, control.lastError == "refused", TestProxy.automatic.sorted() == [0, 1] else {
                    fatalError("one refused target did not release both fans")
                }
            default:
                guard TestProxy.manual.isEmpty, control.mode == .auto else {
                    fatalError("a stale helper or cancelled request switched a fan to manual")
                }
            }
            print("PASS \(mode)")
            return
        }
        if mode == "fan-error-race" {
            Task { @MainActor in
                try? await Task.sleep(for: .milliseconds(900))
                control.lastError = "unrelated fan reply"
                try? await Task.sleep(for: .milliseconds(300))
                control.lastError = nil
            }
        }
        if mode == "removal" {
            try? await Task.sleep(for: .milliseconds(600))
            control.removeHelper()
            try? await Task.sleep(for: .seconds(1))
            guard TestService.registrations == 0, TestService.state == .notRegistered else {
                fatalError("recovery reversed explicit helper removal")
            }
            print("PASS removal")
            return
        }
        // Keep Awake after a failed launch recovery: retry it once, then fail fast to the password.
        if mode.hasPrefix("toggle") {
            guard await control.upgrade?.value == false else { fatalError("launch recovery was expected to fail") }
            if mode == "toggle-removal" {
                let toggle = Task { await control.setSleepDisabled(true) }
                try? await Task.sleep(for: .milliseconds(100))
                control.removeHelper()
                _ = await toggle.value
                try? await Task.sleep(for: .seconds(1))
                guard TestService.registrations == 1, TestService.state == .notRegistered else {
                    fatalError("a closed-lid probe in flight registered the removed helper again")
                }
                print("PASS \(mode)")
                return
            }
            if mode == "toggle-concurrent" {
                async let a = control.setSleepDisabled(true)
                async let b = control.setSleepDisabled(false)
                let (first, second) = await (a, b)
                guard first == true, second == true, TestService.registrations == 2, TestProxy.sleeps == 2 else {
                    fatalError("a concurrent toggle skipped the shared recovery and fell back to the password")
                }
                print("PASS \(mode)")
                return
            }
            if mode == "toggle-overlap" {
                TestProxy.holdNext = true
                let probes = TestProxy.probes
                let begun = ContinuousClock.now
                let slow = Task { await control.setSleepDisabled(true) }
                while TestProxy.probes == probes { await Task.yield() }
                let fast = await control.setSleepDisabled(true)
                // The rejection must beat the slow probe's 2 s deadline, or this tests a timeout instead.
                guard ContinuousClock.now - begun < .milliseconds(1800), let release = TestProxy.held else {
                    fatalError("test setup: the held rejection would arrive after the probe deadline")
                }
                release()
                let late = await slow.value
                guard fast == true, late == true, TestService.registrations == 2 else {
                    fatalError("a toggle whose probe outlived a successful retry fell back to the password")
                }
                print("PASS \(mode)")
                return
            }
            if mode == "toggle-relaunch" {
                guard await control.setSleepDisabled(true) == nil, TestService.unregistrations == 2 else {
                    fatalError("toggle did not spend its recovery retry")
                }
                // The helper now works, but its first handshake is interrupted (relaunching), then the
                // cached connection is invalid: each gets one fresh handshake, without registering again.
                TestProxy.healthy = true
                TestProxy.failOnce = NSXPCConnectionInterrupted
                guard await control.setSleepDisabled(false) == true, TestService.unregistrations == 2 else {
                    fatalError("a relaunching helper fell back to the password after the retry was spent")
                }
                TestProxy.failOnce = NSXPCConnectionInvalid
                guard await control.setSleepDisabled(true) == true, TestService.unregistrations == 2 else {
                    fatalError("an invalid cached connection fell back to the password")
                }
                print("PASS \(mode)")
                return
            }
            if mode == "toggle-silent" {
                guard await control.setSleepDisabled(true) == nil, TestService.unregistrations == 2 else {
                    fatalError("toggle did not spend its recovery retry")
                }
                // The registered helper now stops answering: one probe deadline, then the password.
                TestProxy.silent = true
                let probes = TestProxy.probes, start = ContinuousClock.now
                guard await control.setSleepDisabled(false) == nil, TestProxy.probes == probes + 1,
                      ContinuousClock.now - start < .seconds(3) else {
                    fatalError("a spent retry made a silent helper wait out the probe deadline twice")
                }
                print("PASS \(mode)")
                return
            }
            let first = await control.setSleepDisabled(true)
            await Task.yield()
            try? await Task.sleep(for: .milliseconds(50))
            if mode == "toggle-older" {
                guard first == true, TestService.unregistrations == 1, TestProxy.sleeps == 1 else {
                    fatalError("a helper that knows closed-lid mode was replaced instead of used")
                }
            } else if mode == "toggle-older-retry" {
                guard first == true, TestProxy.probes == 7, TestService.unregistrations == 1, TestProxy.sleeps == 1,
                      BatteryManager.shared.connections == 1 else {
                    fatalError("the closed-lid retry replaced a helper that answered with a usable version")
                }
            } else if mode == "toggle-retry" {
                guard first == true, TestService.unregistrations == 2, TestService.registrations == 2,
                      TestProxy.sleeps == 1 else { fatalError("toggle did not retry recovery before the password fallback") }
                guard BatteryManager.shared.connections == 1 else { fatalError("battery control kept the broken helper") }
            } else {
                guard BatteryManager.shared.connections == 0 else { fatalError("battery reconnected after a failed retry") }
                guard first == nil, TestService.unregistrations == 2 else { fatalError("toggle did not retry recovery once") }
                let start = ContinuousClock.now
                let second = await control.setSleepDisabled(false)
                guard second == nil, TestService.unregistrations == 2, ContinuousClock.now - start < .seconds(1) else {
                    fatalError("a failed helper retried recovery again or waited out the probe deadline")
                }
            }
            print("PASS \(mode)")
            return
        }
        // This is the battery's startup path; it must wait for replacement before probing.
        let version = await control.helperVersion()
        let recovered = await control.upgrade?.value
        switch mode {
        case "current", "transient":
            guard recovered == true, version == FanHelper.version, TestService.registrations == 0,
                  TestConnection.invalidations == 0 else { fatalError("healthy helper was replaced") }
        case "legacy", "older":
            guard recovered == true, version == FanHelper.version, TestService.unregistrations == 1,
                  TestService.registrations == 1, control.lastError == nil else {
                fatalError("battery did not wait for verified replacement")
            }
            let replacement = control.connection
            try? await Task.sleep(for: .seconds(1))
            guard replacement != nil, control.connection === replacement else {
                fatalError("late invalidation cleared the replacement")
            }
        case "stale-enabled", "fan-error-race":
            guard recovered == false, version == nil, TestService.registrations == 1,
                  control.lastError?.contains("test.unregister") == true else {
                fatalError("stale enabled service was reported as repaired or lost its registration error")
            }
        case "silent-replacement", "older-replacement":
            guard recovered == false, TestService.registrations == 1,
                  control.lastError?.contains("updated version") == true,
                  version == (mode == "older-replacement" ? 3 : nil) else {
                fatalError("verification retried registration or hid the failed version probe")
            }
        case "approval":
            guard recovered == false, version == nil, control.helper == .needsApproval else {
                fatalError("approval was reported as a working helper")
            }
            TestService.state = .enabled
            guard await control.helperVersion() == FanHelper.version else { fatalError("approval did not recover without relaunch") }
        case "timeout":
            guard recovered == false, version == nil, TestService.registrations == 0 else {
                fatalError("slow helper was replaced")
            }
        default: fatalError("unknown scenario")
        }
        print("PASS \(mode)")
    }
}
'''

with tempfile.TemporaryDirectory(prefix="orbit-helper-startup-") as scratch:
    path = pathlib.Path(scratch)
    swift = path / "tests.swift"
    swift.write_text(harness)
    binary = path / "tests"
    subprocess.run(["swiftc", "-swift-version", "5", "-parse-as-library", str(swift), "-o", str(binary)], check=True)
    modes = ["current", "transient", "legacy", "older", "stale-enabled", "approval", "timeout", "removal",
             "fan-error-race", "silent-replacement", "older-replacement", "toggle-retry", "toggle-fail", "toggle-older", "toggle-concurrent", "toggle-removal",
             "toggle-older-retry", "toggle-silent", "toggle-overlap",
             "toggle-relaunch", "fan-upgrade", "fan-stale", "fan-cancel", "fan-refused"]
    selected = sys.argv[1:] or modes
    if any(mode not in modes for mode in selected):
        raise SystemExit("unknown scenario")
    for mode in selected:
        subprocess.run([str(binary), mode], check=True, timeout=20)
