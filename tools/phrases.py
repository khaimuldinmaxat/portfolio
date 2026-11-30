# Тексты реплик шрифтом GNF -> SVG-пути в координатах узла Speech line (кегль 15, базовая линия y=14)
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import json, sys
# Путь к GNF.ttf: переменная окружения GNF_TTF, иначе — загрузка в чат (шрифт в репозиторий не кладём)
import os
f = TTFont(os.environ.get('GNF_TTF', '/mnt/user-data/uploads/gnf/GNF.ttf'))
gs = f.getGlyphSet(); cmap = f.getBestCmap(); hmtx = f['hmtx']
UPM = f['head'].unitsPerEm; SIZE = 15; S = SIZE / UPM; BASE = 14.0
def build(text, ls_pct=0.0):
    ls = SIZE * ls_pct / 100
    x = 0.0; paths = []; edges = []; ink_r = 0.0
    for i, ch in enumerate(text):
        g = cmap[ord(ch)]
        adv = hmtx[g][0] * S
        bp = BoundsPen(gs); gs[g].draw(bp)
        if bp.bounds:
            pen = SVGPathPen(gs, ntos=lambda v: ('%.3f' % v).rstrip('0').rstrip('.'))
            gs[g].draw(TransformPen(pen, (S, 0, 0, -S, x, BASE)))
            paths.append(pen.getCommands())
            ink_r = x + bp.bounds[2] * S
        edges.append(round(ink_r, 2))
        x += adv + (ls if i < len(text) - 1 else 0)
    return {'d': ''.join(paths), 'edges': edges, 'width': round(x, 2)}
if __name__ == '__main__':
    print(json.dumps(build(sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 0))[:300])

def adv_list(text, ls_pct=0.0):
    ls = SIZE * ls_pct / 100; x = 0.0; out = []
    for i, ch in enumerate(text):
        x += hmtx[cmap[ord(ch)]][0] * S
        out.append(round(x, 2))
        x += ls
    return out
