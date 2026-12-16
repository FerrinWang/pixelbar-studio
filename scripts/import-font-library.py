"""Convert reviewed author sources, without executing upstream build scripts.
Requires fontTools==4.60.1. Rasterises pixel-aligned straight outlines only;
refuses curves instead of silently substituting a system font or antialiasing.
"""
import hashlib, io, json, math, re, sys, tarfile, zipfile
from pathlib import Path
from fontTools.ttLib import TTFont

work = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / 'web' / 'fonts'
manifest = []

def checked(name, sha):
    raw = (work / name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != sha:
        raise ValueError('Source checksum mismatch: ' + name)
    return raw

def bdf(raw):
    text = raw.decode('utf8')
    height = int(re.search(r'^PIXEL_SIZE (\d+)', text, re.M)[1])
    ascent = int(re.search(r'^FONT_ASCENT (\d+)', text, re.M)[1])
    glyphs = {}
    for block in text.split('STARTCHAR ')[1:]:
        code = int(re.search(r'^ENCODING (-?\d+)', block, re.M)[1])
        if code < 0:
            continue
        advance = int(re.search(r'^DWIDTH (\d+)', block, re.M)[1])
        box = list(map(int, re.search(r'^BBX (\d+) (\d+) (-?\d+) (-?\d+)', block, re.M).groups()))
        w, h, _, _ = box
        if w > 32:
            raise ValueError('Unsupported glyph width')
        lines = block.split('BITMAP\n')[1].split('ENDCHAR')[0].strip().splitlines()
        if len(lines) != h:
            raise ValueError('Malformed BDF bitmap')
        rows = [int(line, 16) >> (math.ceil(w / 8) * 8 - w) for line in lines]
        glyphs[code] = [advance, *box, *rows]
    return height, ascent, glyphs

def ttf(raw, height, ascent):
    font = TTFont(io.BytesIO(raw))
    glyphs = {}
    for code, name in font.getBestCmap().items():
        advance = round(font['hmtx'].metrics[name][0] / 100)
        coords, ends, flags = font['glyf'][name].getCoordinates(font['glyf'])
        if any(not flag & 1 for flag in flags):
            raise ValueError('Curves are not native pixel outlines: ' + name)
        if not coords:
            glyphs[code] = [advance, 0, 0, 0, 0]
            continue
        points = [(x / 100, y / 100) for x, y in coords]
        left, right = math.floor(min(x for x, y in points)), math.ceil(max(x for x, y in points))
        bottom, top = math.floor(min(y for x, y in points)), math.ceil(max(y for x, y in points))
        w, h = right - left, top - bottom
        if w > 32:
            raise ValueError('Glyph too wide: ' + name)
        edges, start = [], 0
        for end in ends:
            polygon = points[start:end + 1]
            edges.extend(zip(polygon, polygon[1:] + polygon[:1]))
            start = end + 1
        rows = []
        for row in range(h):
            y, crossings = top - row - .5, []
            for (x1, y1), (x2, y2) in edges:
                if min(y1, y2) <= y < max(y1, y2):
                    crossings.append((x1 + (y - y1) * (x2 - x1) / (y2 - y1), 1 if y2 > y1 else -1))
            crossings.sort()
            bits, winding, i = 0, 0, 0
            for col in range(w):
                while i < len(crossings) and crossings[i][0] <= left + col + .5:
                    winding += crossings[i][1]
                    i += 1
                bits = (bits << 1) | int(winding != 0)
            rows.append(bits)
        glyphs[code] = [advance, w, h, left, bottom, *rows]
    return height, ascent, glyphs

def save(id, data, source, source_hash, license_text, spdx, original):
    height, ascent, glyphs = data
    value = dict(id=id, height=height, ascent=ascent, version='2026-10-24-source-snapshot', glyphs=glyphs)
    (out / (id + '.json')).write_text(json.dumps(value, separators=(',', ':')))
    license_dir = out / 'licenses' / id
    license_dir.mkdir(parents=True, exist_ok=True)
    (license_dir / 'LICENSE.txt').write_bytes(license_text)
    record = dict(id=id, source=source, sourceSHA256=source_hash, license=spdx, originalFamily=original, glyphs=len(glyphs), height=height)
    (license_dir / 'SOURCE.json').write_text(json.dumps(record, ensure_ascii=False, indent=2) + '\n')
    manifest.append(record)
    print(id, height, len(glyphs))

archive = checked('boutique.zip', '21b20cb3aae4dd6a11a3fe78cc3ba6357052bc92a3448eaa97338e4ffed28a5f')
z = zipfile.ZipFile(io.BytesIO(archive))
license_text = z.read('BoutiqueBitmap9x9-main/OFL.txt')
if b'SIL OPEN FONT LICENSE Version 1.1' not in license_text:
    raise ValueError('Missing full OFL and inherited notices')
for id, filename in [('pbmini11', 'BoutiqueBitmap9x9_1.93.ttf'), ('pbminibold11', 'BoutiqueBitmap9x9_Bold_1.93.ttf')]:
    save(id, ttf(z.read('BoutiqueBitmap9x9-main/' + filename), 11, 8), 'https://github.com/scott0107000/BoutiqueBitmap9x9 (1.93; ' + filename + ')', hashlib.sha256(archive).hexdigest(), license_text, 'OFL-1.1 with retained M+ notices', 'BoutiqueBitmap9x9')

raw = checked('cubic.ttf', '0193f5f033612496df6b45ee92ac3b335bc6a5a24ff95da55ca87b33e57dcf62')
license_text = checked('cubic-OFL.txt', '2b6e5938e5cffa0b9e183bd05f8c363e174e7ebed1a0556e2855fd1707fa2188')
save('pbgrid14', ttf(raw, 14, 10), 'https://github.com/ACh-K/Cubic-11/blob/v1.500/fonts/ttf/Cubic_11.ttf', hashlib.sha256(raw).hexdigest(), license_text, 'OFL-1.1 with retained M+ notices', 'Cubic 11')

raw = checked('spleen8.bdf', '40488184d075d0c752cdd239b441c5ece51e50b353156f2496c756c384ab01cb')
save('spleen8', bdf(raw), 'https://github.com/fcambus/spleen/blob/master/spleen-5x8.bdf', hashlib.sha256(raw).hexdigest(), checked('spleen-LICENSE', 'f33fe8679d5b2abecc4f1313ce6c6bfa58262964de5f7bca146596a7318047af'), 'BSD-2-Clause', 'Spleen 5x8 2.2.0')

raw = checked('cozette13.bdf', '8d740166af3a14053773ac7a8846bf288c8818a44f73ab28d4725d91b03a5639')
save('cozette13', bdf(raw), 'https://github.com/the-moonwitch/Cozette/releases/tag/v.1.30.0', hashlib.sha256(raw).hexdigest(), checked('cozette-LICENSE', '8c9305274e34b8af62d500b15276fc7e723f3a83bdd5fcd46c43df53b88f9454'), 'MIT', 'Cozette 1.30.0')

raw = checked('tamzen12.bdf', 'f8a41291927783ae9d2c10efc242e53d620ba5ea689daecd943e91f84d5f9203')
save('tamzen12', bdf(raw), 'https://github.com/sunaku/tamzen-font/blob/master/bdf/Tamzen6x12r.bdf', hashlib.sha256(raw).hexdigest(), checked('tamzen-LICENSE', 'a968208958611502ff494de85aa5cf1b1dd6c8b5bc9561a6f793dc4a36d2619e'), 'Tamsyn/Tamzen permissive', 'Tamzen 6x12')
(out / 'library-sources.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
