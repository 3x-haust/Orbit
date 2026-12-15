import Foundation

private final class Device {
    var keys: [String: Double] = ["FNum": 2, "F0Md": 0, "F1Md": 0, "Ftst": 0,
                                  "F0Ac": 1350, "F0Mn": 1350, "F0Mx": 5777, "F0Tg": 1350,
                                  "F1Ac": 1458, "F1Mn": 1350, "F1Mx": 5777, "F1Tg": 1458]
    var writes: [String] = []
    var refused: Set<String> = []
    var ignored: Set<String> = []
    var work: [() -> Void] = []
    var hot = false
    var locked = false
    var replies: [String?] = []
    lazy var controller = FanController(
        read: { [unowned self] in self.keys[$0] },
        write: { [unowned self] in self.write($0, $1) },
        hot: { [unowned self] in self.hot },
        retry: { [unowned self] in self.work.append($0) }
    )

    func write(_ key: String, _ bytes: [UInt8]) -> Bool {
        let value = bytes.count == 4 ? Double(bytes.withUnsafeBytes { $0.loadUnaligned(as: Float.self) }) : Double(bytes[0])
        let change = "\(key)=\(Int(value))"
        writes.append(change)
        guard keys[key] != nil, !refused.contains(change) else { return false }
        if locked, key.lowercased().hasSuffix("md"), value == 1, keys["Ftst"] != 1 { return false }
        if !ignored.contains(change) { keys[key] = value }
        return true
    }

    func request(_ id: Int = 0, _ rpm: Double = 3000) {
        controller.setFan(id, rpm: rpm) { [unowned self] in self.replies.append($0) }
    }

    func drain() {
        var limit = 200
        while !work.isEmpty {
            precondition(limit > 0, "unbounded retries")
            limit -= 1
            work.removeFirst()()
        }
    }

    var automatic: Bool { keys["F0Md"] == 0 && keys["F1Md"] == 0 && keys["Ftst"] == 0 }
}

@main struct FanControllerTests {
    static func main() {
        var failed = 0, total = 0
        func test(_ name: String, _ run: (Device) -> Bool) {
            let d = Device()
            let ok = run(d)
            total += 1
            if !ok { failed += 1 }
            print("\(ok ? "PASS" : "FAIL") \(name)")
            if !ok { print("  writes: \(d.writes.suffix(8)), replies: \(d.replies)") }
        }

        test("Startup clears stale Ftst with two automatic Md fans") { d in
            d.keys["Ftst"] = 1
            d.controller.recover()
            return d.automatic && d.writes == ["Ftst=0"]
        }
        test("Automatic startup leaves normal settings untouched") { d in
            d.controller.recover()
            d.controller.watchdog()
            return d.writes.isEmpty
        }
        test("M4 unlock, target and automatic handoff") { d in
            d.locked = true
            d.keys["F0Md"] = 3
            d.request()
            d.drain()
            guard d.keys["F0Md"] == 1, d.keys["F0Tg"] == 3000, d.replies == [nil] else { return false }
            return d.controller.setAutomatic(0) && d.automatic &&
                d.writes == ["F0Md=1", "Ftst=1", "F0Md=1", "F0Tg=3000", "F0Md=0", "Ftst=0"]
        }
        test("Lowercase md works without Ftst and clamps targets") { d in
            d.keys["Ftst"] = nil
            d.keys["F0md"] = d.keys.removeValue(forKey: "F0Md")
            d.request(0, 1)
            d.request(0, 8000)
            return d.controller.setAutomatic(0) && d.writes == ["F0md=1", "F0Tg=1350", "F0Tg=5777", "F0md=0"]
        }
        test("Last manual fan releases Ftst, with mixed key casing") { d in
            d.locked = true
            d.keys["F1md"] = d.keys.removeValue(forKey: "F1Md")
            d.request()
            d.request(1)
            d.drain()
            guard d.controller.setAutomatic(0), d.keys["Ftst"] == 1, d.keys["F1md"] == 1 else { return false }
            return d.controller.setAutomatic(1) && d.keys["Ftst"] == 0 && d.writes.filter { $0 == "Ftst=0" }.count == 1
        }
        test("Missing mode never enables test mode") { d in
            d.keys["F0Md"] = nil
            d.request()
            d.drain()
            return d.writes.isEmpty && d.replies.count == 1 && d.replies[0] != nil
        }
        test("Unreadable or unknown peer mode prevents unlocking") { d in
            d.locked = true
            d.keys["F1Md"] = 2
            d.request()
            d.drain()
            return !d.writes.contains("Ftst=1") && d.replies.count == 1 && d.replies[0] != nil
        }
        test("Unseen manual peer is protected even without an RPM reading") { d in
            d.keys["Ftst"] = 1
            d.keys["F1Ac"] = nil
            d.keys["F1Md"] = 1
            d.controller.recover()
            d.controller.releaseAll()
            d.controller.watchdog()
            return d.writes.isEmpty
        }
        test("No automatic reset from an empty or incomplete inventory") { d in
            d.keys["Ftst"] = 1
            d.keys["FNum"] = 0
            d.controller.recover()
            d.keys["FNum"] = 2
            d.keys["F1Md"] = nil
            d.controller.watchdog()
            guard d.writes.isEmpty else { return false }
            d.keys["F1Md"] = 3
            d.controller.watchdog()
            return d.writes == ["Ftst=0"]
        }
        test("Mode timeout rolls back Ftst once, without a target write") { d in
            d.refused = ["F0Md=1"]
            d.request()
            d.drain()
            return d.automatic && d.replies.count == 1 && d.replies[0] != nil &&
                d.writes.filter { $0.hasPrefix("Ftst") } == ["Ftst=1", "Ftst=0"] && !d.writes.contains("F0Tg=3000")
        }
        test("Rejected target rolls back manual mode and Ftst") { d in
            d.locked = true
            d.refused = ["F0Tg=3000"]
            d.request()
            d.drain()
            return d.automatic && d.replies.count == 1 && d.replies[0] != nil
        }
        test("Rejected target also rolls back direct manual mode") { d in
            d.refused = ["F0Tg=3000"]
            d.request()
            return d.automatic && d.replies.count == 1 && d.replies[0] != nil
        }
        test("Watchdog retries a refused automatic write") { d in
            d.locked = true
            d.request()
            d.drain()
            d.refused = ["F0Md=0"]
            guard !d.controller.setAutomatic(0), d.keys["Ftst"] == 1 else { return false }
            d.refused = []
            d.controller.watchdog()
            return d.automatic
        }
        test("Watchdog retries a reset that did not stick") { d in
            d.locked = true
            d.request()
            d.drain()
            d.ignored = ["Ftst=0"]
            guard !d.controller.setAutomatic(0) else { return false }
            d.ignored = []
            d.controller.watchdog()
            return d.automatic
        }
        test("Disconnect or sleep cancels retries and hands back both fans") { d in
            d.locked = true
            d.request()
            d.request(1)
            d.controller.releaseAll()
            d.drain()
            return d.automatic && !d.writes.contains("F0Tg=3000") && d.replies.count == 2
        }
        test("A cancelled retry cannot revive an old request") { d in
            d.locked = true
            d.request()
            guard d.controller.setAutomatic(0) else { return false }
            d.request(0, 4200)
            d.drain()
            return !d.writes.contains("F0Tg=3000") && d.keys["F0Tg"] == 4200 && d.replies.count == 2
        }
        test("Renewals update a pending target without extending its timeout") { d in
            d.locked = true
            d.request()
            d.request(0, 4400)
            d.drain()
            return d.replies == [nil, nil] && d.keys["F0Tg"] == 4400 && !d.writes.contains("F0Tg=3000")
        }
        test("A lapsed lease restores automatic control even when RPM disappears") { d in
            d.locked = true
            d.request()
            d.drain()
            d.keys["F0Ac"] = nil
            d.controller.watchdog(now: Date().addingTimeInterval(FanHelper.leaseSeconds + 1))
            return d.automatic
        }
        test("Thermal override runs at the fan maximum without renewing its lease") { d in
            d.request()
            d.hot = true
            d.controller.watchdog()
            guard d.keys["F0Tg"] == 5777 else { return false }
            d.controller.watchdog(now: Date().addingTimeInterval(FanHelper.leaseSeconds + 1))
            return d.automatic
        }
        test("Invalid fan ID cannot block cleanup of another fan") { d in
            d.locked = true
            d.request()
            d.drain()
            guard !d.controller.setAutomatic(9) else { return false }
            return d.controller.setAutomatic(0) && d.automatic
        }
        test("Explicit auto also clears a test flag raised after startup") { d in
            d.controller.recover()
            d.keys["Ftst"] = 1
            return d.controller.setAutomatic(0) && d.automatic && !d.controller.needsWatchdog
        }
        test("Refused Ftst never leaves the request pending") { d in
            d.locked = true
            d.refused = ["Ftst=1"]
            d.request()
            return d.automatic && d.replies.count == 1 && d.replies[0] != nil && !d.controller.needsWatchdog
        }
        test("A lost mode change cannot write a target") { d in
            d.ignored = ["F0Md=1"]
            d.request()
            return d.writes == ["F0Md=1"] && d.automatic && d.replies.count == 1 && d.replies[0] != nil
        }
        test("An expired fan still gets heat protection if automatic mode is refused") { d in
            d.request()
            d.hot = true
            d.refused = ["F0Md=0"]
            d.controller.watchdog(now: Date().addingTimeInterval(FanHelper.leaseSeconds + 1))
            guard d.keys["F0Tg"] == 5777 && d.controller.needsWatchdog else { return false }
            d.refused = []
            d.controller.watchdog()
            return d.automatic && !d.controller.needsWatchdog
        }
        test("A second fan timing out cannot take control from the first") { d in
            d.locked = true
            d.request(0)
            d.drain()
            d.refused = ["F1Md=1"]
            d.request(1)
            d.drain()
            guard d.keys["F0Md"] == 1, d.keys["Ftst"] == 1, d.replies.count == 2, d.replies[1] != nil else { return false }
            return d.controller.setAutomatic(0) && d.automatic && !d.controller.needsWatchdog
        }
        test("A hot chip overrides a pending manual target at write time") { d in
            d.locked = true
            d.request()
            d.hot = true
            d.drain()
            return d.keys["F0Tg"] == 5777 && d.controller.needsWatchdog
        }
        print("\(total - failed)/\(total) fan controller checks passed")
        if failed != 0 { exit(1) }
    }
}
