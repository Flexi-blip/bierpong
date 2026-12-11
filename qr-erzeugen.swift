// Erzeugt die sechs QR-Codes als SVG in den Ordner qr/. Aufruf auf dem Mac: swift qr-erzeugen.swift
// Nur nötig, wenn sich die Adresse der Seite ändert. Dann müssen auch alle Sticker neu gedruckt werden.
// Den Admin-Code erzeugt admin-einrichten.mjs über: swift qr-erzeugen.swift admin
import CoreImage
import Foundation

let basis = "https://flexi-blip.github.io/bierpong/"
let codes = ["s": "?k=s", "t": "?k=t", "c": "?k=c", "k": "?k=k", "start": "", "david": "?p=david"]
let rand = 4 // weiße Ruhezone in Modulen, wie der QR-Standard sie verlangt

try FileManager.default.createDirectory(atPath: "qr", withIntermediateDirectories: true)
let kontext = CIContext()

// Schreibt einen QR-Code als SVG und gibt zurück, wie viele Module er breit ist.
func schreibe(_ name: String, _ inhalt: String, korrektur: String) throws -> Int {
    let filter = CIFilter(name: "CIQRCodeGenerator")!
    filter.setValue(inhalt.data(using: .utf8)!, forKey: "inputMessage")
    filter.setValue(korrektur, forKey: "inputCorrectionLevel")
    let bild = filter.outputImage!
    let cg = kontext.createCGImage(bild, from: bild.extent)!

    // Ein Pixel ist ein Modul. Als Graustufen auslesen.
    let n = cg.width
    var pixel = [UInt8](repeating: 255, count: n * n)
    let ctx = CGContext(data: &pixel, width: n, height: n, bitsPerComponent: 8, bytesPerRow: n,
                        space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue)!
    ctx.interpolationQuality = .none
    ctx.draw(cg, in: CGRect(x: 0, y: 0, width: n, height: n))
    let dunkel = { (x: Int, y: Int) in pixel[y * n + x] < 128 }

    // Den Rand des Generators abschneiden und durch die eigene Ruhezone ersetzen.
    let belegt = (0..<n).filter { i in (0..<n).contains { dunkel($0, i) } }
    let start = belegt.first!, module = belegt.last! - start + 1
    var pfad = ""
    for y in 0..<module {
        var x = 0
        while x < module {
            guard dunkel(start + x, start + y) else { x += 1; continue }
            var ende = x
            while ende < module && dunkel(start + ende, start + y) { ende += 1 }
            pfad += "M\(x + rand) \(y + rand)h\(ende - x)v1h-\(ende - x)z"
            x = ende
        }
    }
    let seite = module + 2 * rand
    let svg = """
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 \(seite) \(seite)" shape-rendering="crispEdges"><rect width="\(seite)" height="\(seite)" fill="#fff"/><path d="\(pfad)"/></svg>

    """
    try svg.write(toFile: "qr/\(name).svg", atomically: true, encoding: .utf8)
    return module
}

if CommandLine.arguments.dropFirst().first == "admin" {
    // Der Admin-Code enthält den geheimen Schlüssel. Er kommt über die Standardeingabe und wird nicht angezeigt.
    // qr/admin.svg steht in .gitignore und bleibt auf diesem Mac.
    let schluessel = (readLine() ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
    guard schluessel.range(of: "^github_pat_[A-Za-z0-9_]+$", options: .regularExpression) != nil else {
        print("Das ist kein GitHub-Schlüssel (er beginnt mit github_pat_).")
        exit(1)
    }
    // Stufe M: Der Code ist lang und klebt flach, nicht auf einem Becher.
    let module = try schreibe("admin", basis + "?p=admin#" + schluessel, korrektur: "M")
    print("qr/admin.svg  \(module)x\(module) Module")
} else {
    for (name, anhang) in codes.sorted(by: { $0.key < $1.key }) {
        // Stufe Q: 25 % Fehlerkorrektur, wegen runder und nasser Becher
        let module = try schreibe(name, basis + anhang, korrektur: "Q")
        print("qr/\(name).svg  \(module)x\(module) Module  \(basis + anhang)")
    }
}
