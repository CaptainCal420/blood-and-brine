"""Turn the letters of the title font (Pirata One, SIL OFL) into outlines the 3D lettering can extrude: python tools/glyphs.py"""
import json, string
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
f = TTFont('vendor/fonts/pirata-one-latin-400-normal.woff2'); gs, cm, u = f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm; out = {}
r = lambda p: [round(p[0] / u, 3), round(p[1] / u, 3)]
for ch in string.ascii_letters + "!?,'&.-":
    if ord(ch) not in cm: continue
    pen = DecomposingRecordingPen(gs); g = gs[cm[ord(ch)]]; g.draw(pen); o = []
    for op, a in pen.value:
        if op == 'moveTo': o.append(['M', *r(a[0])])
        elif op == 'lineTo': o.append(['L', *r(a[0])])
        elif op == 'curveTo': o.append(['C', *r(a[0]), *r(a[1]), *r(a[2])])
        elif op == 'qCurveTo':
            for i, c in enumerate(a[:-1]):
                e = a[-1] if i == len(a) - 2 else ((c[0] + a[i + 1][0]) / 2, (c[1] + a[i + 1][1]) / 2); o.append(['Q', *r(c), *r(e)])
    out[ch] = [round(g.width / u, 3), o]
open('src/glyphs.js', 'w', encoding='utf8', newline='\n').write('// Made by tools/glyphs.py from Pirata One (SIL Open Font License). [width, outline] per letter, in ems.\nexport const GLYPHS = ' + json.dumps(out, separators=(',', ':')) + ';\n'); print(len(out), 'letters')
