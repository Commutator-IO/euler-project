import Foundation
import Vision
import ImageIO
// Reads image files named on standard input, one per line; prints one JSON line for each: words with their boxes, from 0 to 1, origin at the top left.
while let path = readLine() {
  var out: [[Any]] = []
  if let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: path) as CFURL, nil), let img = CGImageSourceCreateImageAtIndex(src, 0, nil) {
    let r = VNRecognizeTextRequest()
    r.recognitionLevel = .accurate
    r.usesLanguageCorrection = false
    r.recognitionLanguages = ["fr-FR", "de-DE", "it-IT", "en-US"]
    try? VNImageRequestHandler(cgImage: img, options: [:]).perform([r])
    for (n, o) in (r.results ?? []).enumerated() {
      guard let c = o.topCandidates(1).first else { continue }
      let s = c.string
      var i = s.startIndex
      while i < s.endIndex {
        while i < s.endIndex, s[i] == " " { i = s.index(after: i) }
        var j = i
        while j < s.endIndex, s[j] != " " { j = s.index(after: j) }
        if i < j { let b = ((try? c.boundingBox(for: i..<j)) ?? nil)?.boundingBox ?? o.boundingBox
          let f = { (x: CGFloat) in Double(round(x * 10000) / 10000) }
          out.append([String(s[i..<j]), n, f(b.minX), f(1 - b.maxY), f(b.width), f(b.height)]) }
        i = j
      }
    }
  }
  print(String(data: try! JSONSerialization.data(withJSONObject: out), encoding: .utf8)!)
  fflush(stdout)
}
