import AppKit
@testable import Orbit

/// With "Save to folder" on, every screenshot lands in the "Save to" folder; off, none does. Trashing a capture takes its saved copy too.
/// `--live <folder>` takes one real full-screen capture through CaptureService.start(.screen) into that folder.
@main struct CaptureSaveFolderTests {
    @MainActor static func main() async throws {
        _ = NSApplication.shared
        NSApp.setActivationPolicy(.accessory)
        let args = Array(CommandLine.arguments.dropFirst())
        let fm = FileManager.default

        if args.first == "--live", args.count == 2 {
            let folder = URL(fileURLWithPath: args[1], isDirectory: true)
            Pref.defaults.set(folder.path, forKey: Pref.captureSaveFolder)
            Pref.defaults.set(true, forKey: Pref.captureAutoSave)
            defer { Pref.defaults.removeObject(forKey: Pref.captureSaveFolder); Pref.defaults.removeObject(forKey: Pref.captureAutoSave) }
            let before = Set((try? fm.contentsOfDirectory(atPath: folder.path)) ?? [])
            CaptureService.shared.start(.screen)
            for _ in 0..<100 where CaptureService.shared.isCapturing || CaptureService.shared.recent.isEmpty {
                try await Task.sleep(nanoseconds: 100_000_000)
            }
            let added = Set((try? fm.contentsOfDirectory(atPath: folder.path)) ?? []).subtracting(before).filter { $0.hasPrefix("Orbit") }
            guard let name = added.first else {
                print("FAIL: no new Orbit screenshot in \(folder.path)")
                Pref.defaults.removeObject(forKey: Pref.captureSaveFolder); Pref.defaults.removeObject(forKey: Pref.captureAutoSave)
                exit(1)
            }
            print("PASS live: \(folder.appendingPathComponent(name).path)")
            return
        }

        guard let scratch = args.first else { fatalError("Usage: <scratch directory> | --live <folder>") }
        let folder = URL(fileURLWithPath: scratch, isDirectory: true).appendingPathComponent("스크린샷 \(UUID().uuidString)")
        try fm.createDirectory(at: folder, withIntermediateDirectories: true)
        Pref.defaults.set(folder.path, forKey: Pref.captureSaveFolder)
        Pref.defaults.set(true, forKey: Pref.captureAutoSave)
        defer { Pref.defaults.removeObject(forKey: Pref.captureSaveFolder); Pref.defaults.removeObject(forKey: Pref.captureAutoSave) }

        var failures = 0
        func check(_ ok: Bool, _ name: String) {
            print(ok ? "PASS \(name)" : "FAIL \(name)")
            if !ok { failures += 1 }
        }

        let ctx = CGContext(data: nil, width: 40, height: 30, bitsPerComponent: 8, bytesPerRow: 0,
                            space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
        ctx.setFillColor(NSColor.systemPink.cgColor)
        ctx.fill(CGRect(x: 0, y: 0, width: 40, height: 30))

        CaptureService.shared.finish(ctx.makeImage()!, scale: 1)
        guard let capture = CaptureService.shared.recent.first else { print("FAIL no capture stored"); exit(1) }
        QuickAccess.shared.dismiss(capture)
        let copy = folder.appendingPathComponent(capture.fileURL.lastPathComponent)
        check(fm.fileExists(atPath: copy.path), "a finished screenshot is copied into the save folder")
        check(fm.contentsEqual(atPath: copy.path, andPath: capture.fileURL.path), "the saved copy matches the stored capture")

        // Saving a file that already lives in the save folder must not delete it.
        let inFolder = Capture(image: capture.image, fileURL: copy)
        check(CaptureService.shared.save(inFolder) == copy && fm.fileExists(atPath: copy.path), "saving a file inside the save folder keeps it")

        try CaptureService.trash(capture.fileURL)
        CaptureService.shared.remove(capture)
        check(!fm.fileExists(atPath: capture.fileURL.path), "trash removes the stored capture")
        check(!fm.fileExists(atPath: copy.path), "trash removes the saved copy")

        // "Save to folder" off: the capture stays in Orbit's library only, until Save is pressed.
        Pref.defaults.set(false, forKey: Pref.captureAutoSave)
        try await Task.sleep(nanoseconds: 1_100_000_000)  // file names carry the second
        CaptureService.shared.finish(ctx.makeImage()!, scale: 1)
        if let off = CaptureService.shared.recent.first, off.id != capture.id {
            QuickAccess.shared.dismiss(off)
            let offCopy = folder.appendingPathComponent(off.fileURL.lastPathComponent)
            check(fm.fileExists(atPath: off.fileURL.path), "with the toggle off the capture is still stored")
            check(!fm.fileExists(atPath: offCopy.path), "with the toggle off nothing is written to the save folder")
            check(CaptureService.shared.save(off) == offCopy && fm.fileExists(atPath: offCopy.path), "with the toggle off Save still saves")
            try CaptureService.trash(off.fileURL)
            CaptureService.shared.remove(off)
        } else {
            check(false, "with the toggle off the capture is still stored")
        }

        try? fm.removeItem(at: folder)
        print(failures == 0 ? "All capture save-folder tests passed" : "\(failures) failure(s)")
        exit(failures == 0 ? 0 : 1)
    }
}
