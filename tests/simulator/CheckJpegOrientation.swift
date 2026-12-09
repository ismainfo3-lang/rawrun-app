import Foundation
import ImageIO

let folder = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
let options: [CFString: Any] = [
    kCGImageSourceCreateThumbnailFromImageAlways: true,
    kCGImageSourceCreateThumbnailWithTransform: true,
    kCGImageSourceThumbnailMaxPixelSize: 16
]
for expected in 1...8 {
    let url = folder.appendingPathComponent("\(expected).jpg")
    guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
          let props = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [String: Any],
          let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else {
        fatalError("ImageIO could not decode orientation \(expected)")
    }
    let orientation = props[kCGImagePropertyOrientation as String] as? Int ?? 1
    let expectedSize = expected >= 5 ? (8, 16) : (16, 8)
    guard orientation == expected, (image.width, image.height) == expectedSize,
          props[kCGImagePropertyGPSDictionary as String] == nil else {
        fatalError("Unexpected orientation, dimensions or GPS for \(expected)")
    }
}
print("ImageIO decoded all eight orientations and found no GPS metadata.")
