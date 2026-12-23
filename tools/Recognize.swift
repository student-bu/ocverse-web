import Foundation
import AppKit
import PDFKit
import Vision

func recognize(_ image: CGImage) throws -> String {
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = true
    request.recognitionLanguages = ["zh-Hans", "en-US"]
    try VNImageRequestHandler(cgImage: image, options: [:]).perform([request])
    return (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator:"\n")
}
struct Extracted: Encodable {
    let text: String
    let kind: String
    init(_ raw: String = "", _ method: String = "ocr") {
        text = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        kind = text.isEmpty ? "failed" : method
    }
}

func extractPage(_ page: PDFPage, retry: Bool) -> Extracted {
    let text = (page.string ?? "").trimmingCharacters(in:.whitespacesAndNewlines)
    let fallback = Extracted(text, "text")
    if text.count >= 24 && !retry { return fallback }
    let rect = page.bounds(for:.mediaBox)
    let scale = (retry ? 3200 : 2400) / max(1,rect.width,rect.height)
    let thumb = page.thumbnail(of:NSSize(width: max(1,rect.width*scale),height: max(1,rect.height*scale)), for:.mediaBox)
    guard let image = thumb.cgImage(forProposedRect:nil, context:nil, hints:nil),
          let ocr = try? recognize(image), ocr.count > text.count else { return fallback }
    return Extracted(ocr)
}

let path = URL(fileURLWithPath: CommandLine.arguments[1])
let retry = Int(CommandLine.arguments[2]) ?? 0
var pages: [Extracted] = []
if path.pathExtension == "pdf" {
    guard let pdf = PDFDocument(url:path), !pdf.isLocked, pdf.pageCount > 0, pdf.pageCount <= 150, retry <= pdf.pageCount else { exit(2) }
    for index in 0..<pdf.pageCount where retry == 0 || index + 1 == retry {
        pages.append(autoreleasepool {
            guard let page = pdf.page(at:index) else { return Extracted() }
            return extractPage(page, retry: retry != 0)
        })
    }
} else {
    guard let src = CGImageSourceCreateWithURL(path as CFURL,nil),
          let image = CGImageSourceCreateThumbnailAtIndex(src,0,[
              kCGImageSourceCreateThumbnailFromImageAlways:true,
              kCGImageSourceCreateThumbnailWithTransform:true,
              kCGImageSourceThumbnailMaxPixelSize:3200] as CFDictionary) else { exit(5) }
    pages.append(Extracted((try? recognize(image)) ?? ""))
}
FileHandle.standardOutput.write(try JSONEncoder().encode(pages))
