#!/usr/bin/env python3
"""Convert a TTF into a three.js typeface JSON (deterministic, only the glyphs we need).
Usage: python3 scripts/ttf2typeface.py fonts/Anton.ttf fonts/Anton.typeface.json [wght]
"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen

CHARS = ''.join(chr(c) for c in range(32, 127)) + 'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúçÑñ¿¡…–—“”‘’•×'

def r(v):
    return str(round(v))

class TypefacePen(BasePen):
    def __init__(self, glyphset):
        super().__init__(glyphset)
        self.cmds = []
    def _moveTo(self, p):
        self.cmds += ['m', r(p[0]), r(p[1])]
    def _lineTo(self, p):
        self.cmds += ['l', r(p[0]), r(p[1])]
    def _qCurveToOne(self, p1, p2):
        # three.js order: end point, then control point
        self.cmds += ['q', r(p2[0]), r(p2[1]), r(p1[0]), r(p1[1])]
    def _curveToOne(self, p1, p2, p3):
        self.cmds += ['b', r(p3[0]), r(p3[1]), r(p1[0]), r(p1[1]), r(p2[0]), r(p2[1])]
    def _closePath(self):
        pass

def main(src, dst, wght=None):
    font = TTFont(src)
    if wght and 'fvar' in font:
        from fontTools.varLib.instancer import instantiateVariableFont
        font = instantiateVariableFont(font, {'wght': float(wght)})
    gs = font.getGlyphSet()
    cmap = font.getBestCmap()
    hmtx = font['hmtx']
    head = font['head']
    hhea = font['hhea']
    glyphs = {}
    for ch in CHARS:
        name = cmap.get(ord(ch))
        if not name:
            continue
        pen = TypefacePen(gs)
        gs[name].draw(pen)
        adv = hmtx[name][0]
        glyphs[ch] = {'ha': adv, 'x_min': 0, 'x_max': adv, 'o': ' '.join(pen.cmds)}
    name = font['name'].getDebugName(1) or 'Font'
    out = {
        'glyphs': glyphs,
        'familyName': name,
        'ascender': hhea.ascent,
        'descender': hhea.descent,
        'underlinePosition': font['post'].underlinePosition,
        'underlineThickness': font['post'].underlineThickness,
        'boundingBox': {'xMin': head.xMin, 'yMin': head.yMin, 'xMax': head.xMax, 'yMax': head.yMax},
        'resolution': head.unitsPerEm,
        'original_font_information': {'format': 0, 'fontFamily': name},
        'cssFontWeight': 'normal',
        'cssFontStyle': 'normal',
    }
    with open(dst, 'w') as f:
        json.dump(out, f, separators=(',', ':'), sort_keys=True)
    print(dst, len(glyphs), 'glyphs')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else None)
