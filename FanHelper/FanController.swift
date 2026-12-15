import Foundation

final class FanController {
    typealias Reply = (String?) -> Void

    private enum Mode: Double {
        case automatic = 0, manual = 1, system = 3
    }

    private final class Request {
        var rpm: Double
        var replies: [Reply]
        var retries = 60

        init(rpm: Double, reply: @escaping Reply) {
            self.rpm = rpm
            replies = [reply]
        }
    }

    private let read: (String) -> Double?
    private let write: (String, [UInt8]) -> Bool
    private let hot: () -> Bool
    private let retry: (@escaping () -> Void) -> Void
    private var pending: [Int: Request] = [:]
    private var leases: [Int: Date] = [:]
    private var restoring: Set<Int> = []
    private var needsReset = false

    var needsWatchdog: Bool { needsReset || !pending.isEmpty || !leases.isEmpty || !restoring.isEmpty }

    init(read: @escaping (String) -> Double?, write: @escaping (String, [UInt8]) -> Bool,
         hot: @escaping () -> Bool, retry: @escaping (@escaping () -> Void) -> Void) {
        self.read = read
        self.write = write
        self.hot = hot
        self.retry = retry
    }

    private var fanIDs: Range<Int> {
        guard let raw = read("FNum"), let count = Int(exactly: raw), (1...10).contains(count) else { return 0..<0 }
        return 0..<count
    }

    private func mode(_ id: Int) -> (key: String, value: Mode)? {
        for key in ["F\(id)Md", "F\(id)md"] {
            if let value = read(key) {
                return Mode(rawValue: value).map { (key, $0) }
            }
        }
        return nil
    }

    func recover() {
        if read("Ftst") == 1 { needsReset = true }
        resetIfIdle()
    }

    @discardableResult
    private func resetIfIdle() -> Bool {
        guard needsReset, pending.isEmpty, leases.isEmpty, restoring.isEmpty else { return true }
        let ids = fanIDs
        guard !ids.isEmpty else { return false }
        for id in ids {
            guard let current = mode(id) else { return false }
            if current.value == .manual {
                needsReset = false
                return true
            }
        }
        guard let test = read("Ftst") else { return false }
        if test != 0 {
            guard test == 1, write("Ftst", [0]), read("Ftst") == 0 else { return false }
        }
        needsReset = false
        return true
    }

    func setFan(_ id: Int, rpm: Double, reply: @escaping Reply) {
        guard rpm.isFinite, fanIDs.contains(id), read("F\(id)Ac") != nil else { return reply("No fan \(id)") }
        if let request = pending[id] {
            request.rpm = rpm
            request.replies.append(reply)
            return
        }
        guard mode(id) != nil else { return reply("The SMC refused the new speed") }
        let request = Request(rpm: rpm, reply: reply)
        pending[id] = request
        attempt(id, request)
    }

    private func attempt(_ id: Int, _ request: Request) {
        guard pending[id] === request else { return }
        guard let lo = read("F\(id)Mn"), let hi = read("F\(id)Mx"), lo >= 0, hi > lo, hi.isFinite,
              let current = mode(id) else { return fail(id) }
        if current.value != .manual, !write(current.key, [1]) {
            guard request.retries > 0, enableTestMode(for: id) else { return fail(id) }
            request.retries -= 1
            retry { [weak self] in self?.attempt(id, request) }
            return
        }
        let target = Float(hot() ? hi : min(hi, max(lo, request.rpm)))
        guard read(current.key) == Mode.manual.rawValue, write("F\(id)Tg", withUnsafeBytes(of: target) { Array($0) }) else {
            return fail(id)
        }
        restoring.remove(id)
        leases[id] = Date()
        pending[id] = nil
        request.replies.forEach { $0(nil) }
    }

    private func enableTestMode(for id: Int) -> Bool {
        guard let test = read("Ftst"), test == 0 || test == 1 else { return false }
        if test == 0 {
            let ids = fanIDs
            guard ids.contains(id), ids.allSatisfy({ mode($0) != nil }) else { return false }
            needsReset = true
            return write("Ftst", [1]) && read("Ftst") == 1
        }
        needsReset = true
        return true
    }

    private func fail(_ id: Int) {
        restore(id, error: "The SMC refused the new speed")
    }

    @discardableResult
    func setAutomatic(_ id: Int) -> Bool {
        restore(id, error: nil)
    }

    @discardableResult
    private func restore(_ id: Int, error: String?) -> Bool {
        guard pending[id] != nil || leases[id] != nil || restoring.contains(id) || fanIDs.contains(id) else { return false }
        let request = pending.removeValue(forKey: id)
        defer { request?.replies.forEach { $0(error) } }
        leases[id] = nil
        restoring.insert(id)
        guard let current = mode(id) else { return false }
        if current.value == .manual, !write(current.key, [0]) { return false }
        guard let value = read(current.key), value == Mode.automatic.rawValue || value == Mode.system.rawValue else { return false }
        restoring.remove(id)
        if !needsReset, read("Ftst") == 1 { needsReset = true }
        return resetIfIdle()
    }

    func releaseAll() {
        for id in Set(leases.keys).union(pending.keys).union(restoring) { setAutomatic(id) }
        resetIfIdle()
    }

    func watchdog(now: Date = Date()) {
        for id in restoring { setAutomatic(id) }
        for (id, renewed) in leases where now.timeIntervalSince(renewed) > FanHelper.leaseSeconds {
            setAutomatic(id)
        }
        resetIfIdle()
        guard (!leases.isEmpty || !restoring.isEmpty), hot() else { return }
        for id in Set(leases.keys).union(restoring) where pending[id] == nil {
            guard mode(id)?.value == .manual, let maximum = read("F\(id)Mx"), maximum.isFinite, maximum > 0,
                  write("F\(id)Tg", withUnsafeBytes(of: Float(maximum)) { Array($0) }) else {
                if leases[id] != nil { setAutomatic(id) }
                continue
            }
        }
    }
}
