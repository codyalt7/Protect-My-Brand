"""Traces the approved concept's shield and check into clean vector paths.

Input:  docs/brand/approved-concept-01.png (the approved concept, option 01)
Output: scripts/assets/mark-paths.json  {"viewBox": [w, h], "shield": d, "check": d}

Each pixel is assigned to the navy shield or the blue check by projecting its
color onto the white->navy and white->blue lines (so anti-aliased edges and
the concept's gradients classify correctly), thresholded at 50% coverage, and
traced with potrace into Bezier curves. Colors are flattened later; gradients
from the concept are intentionally not reproduced (master brief §02).

Run: python scripts/assets/trace-mark.py   (needs numpy, pillow, potracer)
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image
import potrace

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'docs/brand/approved-concept-01.png'
OUT = Path(__file__).with_name('mark-paths.json')

img = np.asarray(Image.open(SRC).convert('RGB')).astype(float)
mark = img[:345]  # the mark sits above the wordmark
white = np.array([254.0, 254.0, 254.0])
refs = {'shield': np.array([0.0, 15.0, 60.0]), 'check': np.array([5.0, 125.0, 248.0])}

def coverage(ref):
    d = ref - white
    p = mark - white
    t = (p @ d) / (d @ d)
    resid = np.linalg.norm(p - t[..., None] * d, axis=-1)
    return t, resid

t_s, r_s = coverage(refs['shield'])
t_c, r_c = coverage(refs['check'])
shield_mask = (t_s > 0.5) & (r_s <= r_c)
check_mask = (t_c > 0.5) & (r_c < r_s)

ys, xs = np.where(shield_mask | check_mask)
x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
pad = 2
x0, y0 = x0 - pad, y0 - pad
w, h = (x1 + pad) - x0, (y1 + pad) - y0

def trace(mask):
    sub = mask[y0:y0 + h, x0:x0 + w]
    bm = potrace.Bitmap(~sub)  # potracer treats True as white; invert so the shape is filled
    plist = bm.trace(turdsize=40, turnpolicy=potrace.POTRACE_TURNPOLICY_MINORITY, alphamax=1.0, opticurve=True, opttolerance=0.3)
    f = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
    parts = []
    for curve in plist:
        sp = curve.start_point
        d = [f'M{f(sp.x)} {f(sp.y)}']
        for seg in curve.segments:
            if seg.is_corner:
                d.append(f'L{f(seg.c.x)} {f(seg.c.y)}L{f(seg.end_point.x)} {f(seg.end_point.y)}')
            else:
                d.append(f'C{f(seg.c1.x)} {f(seg.c1.y)} {f(seg.c2.x)} {f(seg.c2.y)} {f(seg.end_point.x)} {f(seg.end_point.y)}')
        d.append('Z')
        parts.append(''.join(d))
    return ''.join(parts), len(plist)

shield_d, n_s = trace(shield_mask)
check_d, n_c = trace(check_mask)
OUT.write_text(json.dumps({'viewBox': [int(w), int(h)], 'shield': shield_d, 'check': check_d}, indent=1))
print(f'viewBox {w}x{h}; shield curves {n_s}, check curves {n_c}; {len(shield_d) + len(check_d)} chars')
