import AppKit
import UniformTypeIdentifiers
@testable import Orbit

/// Exercise the same providers used by the edge shelf and the notch without sending files anywhere.
@main struct ShelfDragTests {
    @MainActor static func main() async throws {
        _ = NSApplication.shared
        let shelf = Shelf.shared
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: folder) }

        func check(_ ok: Bool, _ title: String) {
            precondition(ok, title)
            print("PASS \(title)")
        }
        func settle(_ count: Int) async -> Bool {
            for _ in 0..<100 {
                if shelf.items.count == count { return true }
                try? await Task.sleep(for: .milliseconds(20))
            }
            return false
        }
        func fileURL(_ provider: NSItemProvider) async -> URL? {
            await withCheckedContinuation { continuation in
                _ = provider.loadObject(ofClass: URL.self) { url, _ in continuation.resume(returning: url) }
            }
        }

        let original = folder.appendingPathComponent("Orbit 문서 1.pdf")
        let pdf = NSView(frame: NSRect(x: 0, y: 0, width: 64, height: 32))
        try pdf.dataWithPDF(inside: pdf.bounds).write(to: original)
        shelf.add(.file(original))
        let file = shelf.items[0].provider
        check(file.suggestedName == original.lastPathComponent, "keep the PDF filename")
        check(await fileURL(file) == original, "offer the original PDF as a file URL")
        check(file.hasItemConformingToTypeIdentifier(UTType.pdf.identifier), "offer a PDF representation")
        shelf.add(.file(original))
        check(shelf.items.count == 1, "a second copy of the original URL is ignored")

        let image = NSImage(size: NSSize(width: 64, height: 32), flipped: false) { rect in
            NSColor.orange.setFill()
            rect.fill()
            return true
        }
        let source = NSItemProvider(object: image)
        source.suggestedName = "../Orbit Shot.jpeg"
        check(shelf.accept([source]), "accept an image without a file URL")
        check(await settle(2), "load the incoming image")
        let tile = shelf.items[0]
        let drag = tile.provider
        guard let url = await fileURL(drag) else { fatalError("no file URL") }
        check(url.lastPathComponent == "Orbit Shot.png" && drag.suggestedName == url.lastPathComponent,
              "use the suggested basename with the exported format")
        check(url.deletingLastPathComponent().lastPathComponent == "Orbit-Shelf-\(tile.id.uuidString)",
              "keep the generated file inside its own directory")
        check(NSImage(contentsOf: url) != nil, "a file-only receiver can open the PNG")
        check(drag.hasItemConformingToTypeIdentifier(UTType.png.identifier), "offer a PNG representation")
        let png: Data? = await withCheckedContinuation { continuation in
            drag.loadDataRepresentation(forTypeIdentifier: UTType.png.identifier) { data, _ in
                continuation.resume(returning: data)
            }
        }
        check(png?.starts(with: [137, 80, 78, 71]) == true, "an image-only client receives PNG bytes")
        check(await fileURL(tile.provider) == url, "repeat drags reuse the same export")
        check(!shelf.accept([drag]), "ignore an internal re-drop")
        shelf.add(.file(url))
        check(shelf.items.count == 2, "ignore the exported URL even if drag metadata is lost")
        check(shelf.accept([drag, NSItemProvider(object: "Text" as NSString)]), "accept the external part of a mixed drop")
        check(await settle(3) && shelf.items.first?.content == .text("Text"), "add only the text")
        shelf.add(.image(image))
        check(shelf.items.count == 4, "allow a separate copy from outside the shelf")
        let other = shelf.items[0]
        guard let otherURL = await fileURL(other.provider) else { fatalError("no anonymous export") }
        check(otherURL != url && otherURL.pathExtension == "png", "anonymous images get a distinct PNG URL")
        shelf.remove(other)
        shelf.clear()
        check(FileManager.default.fileExists(atPath: url.path), "clearing keeps in-flight transfers readable")
        shelf.discardExportsOnQuit()
        check(!FileManager.default.fileExists(atPath: url.path) && !FileManager.default.fileExists(atPath: otherURL.path),
              "quit cleans up pending exports")
        check(FileManager.default.fileExists(atPath: original.path), "cleanup keeps original files")
    }
}
