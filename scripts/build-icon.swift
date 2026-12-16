import AppKit

let root = URL(fileURLWithPath: CommandLine.arguments[1])
let output = root.appendingPathComponent(".build-cache/PixelBar.iconset")
let assets = root.appendingPathComponent("assets")
try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
try FileManager.default.createDirectory(at: assets, withIntermediateDirectories: true)
func rect(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ color: NSColor, _ radius: CGFloat = 0) {
    color.setFill()
    NSBezierPath(roundedRect: NSRect(x: x, y: y, width: w, height: h), xRadius: radius, yRadius: radius).fill()
}
for (name, size) in [("icon_16x16",16),("icon_16x16@2x",32),("icon_32x32",32),("icon_32x32@2x",64),("icon_128x128",128),("icon_128x128@2x",256),("icon_256x256",256),("icon_256x256@2x",512),("icon_512x512",512),("icon_512x512@2x",1024)] {
    let bitmap = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bitmap)
    let context = NSGraphicsContext.current!.cgContext
    context.scaleBy(x: CGFloat(size)/1024, y: CGFloat(size)/1024)
    let outline = NSBezierPath(roundedRect: NSRect(x: 32,y:32,width:960,height:960), xRadius:210,yRadius:210)
    NSGradient(starting: NSColor(white:0.23,alpha:1), ending: NSColor(white:0.07,alpha:1))!.draw(in:outline,angle:-90)
    let red = NSColor(srgbRed:0.84,green:0.17,blue:0.22,alpha:1)
    rect(145,660,250,16,red,8)
    rect(135,345,754,294,NSColor(white:0.43,alpha:1),52)
    rect(149,359,726,266,NSColor(white:0.04,alpha:1),40)
    rect(259,304,506,18,NSColor(white:0.35,alpha:1),9)
    let pattern = [[1,1,1,0,1,0,1,0,1,1,0,1,0,1,1,1],[1,0,1,0,1,1,1,0,1,0,1,1,0,1,0,1],[1,1,1,0,1,0,1,0,1,1,0,1,0,1,1,1]]
    for row in 0..<3 { for col in 0..<16 {
        let on = pattern[row][col] == 1
        rect(CGFloat(190+col*41),CGFloat(426+(2-row)*48),27,28,on ? (col<4 ? red : NSColor(white:0.92,alpha:1)) : NSColor(white:0.13,alpha:1),3)
    }}
    NSGraphicsContext.restoreGraphicsState()
    let data = bitmap.representation(using:.png,properties:[:])!
    try data.write(to:output.appendingPathComponent(name+".png"))
    if size == 1024 { try data.write(to:assets.appendingPathComponent("PixelBar-icon.png")) }
}
