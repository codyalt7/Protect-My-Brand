"""Builds the ProtectMyBrand logo set as clean, flat SVG (approved concept 01).

Mark geometry: scripts/assets/mark-geometry.json. It was measured from the
approved concept (docs/brand/approved-concept-01.png) with trace-mark.py, then
rebuilt as straight lines and single cubic curves. Wordmark: Montserrat
ExtraBold (800); descriptor: Montserrat SemiBold (600). Both are SIL OFL and
come from the @fontsource/montserrat dev dependency. Text is converted to
outlines, so the files need no installed fonts.

Outputs to public/brand/:
  pmb-mark[-reversed|-mono].svg
  pmb-logo-horizontal[-reversed|-mono].svg   mark + wordmark + descriptor
  pmb-logo-horizontal-compact[-reversed].svg mark + wordmark (small sizes)
  pmb-logo-stacked[-reversed|-mono].svg      mark over wordmark, ruled descriptor
  pmb-wordmark.svg
and public/favicon.svg. No gradients, shadows, or registration mark.

Run (needs fonttools, brotli, uharfbuzz):  python scripts/assets/build-logo.py
"""
import io
import json
from pathlib import Path
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parents[2]
FONTS = ROOT / 'node_modules/@fontsource/montserrat/files'
WORD_FONT = FONTS / 'montserrat-latin-800-normal.woff2'
DESC_FONT = FONTS / 'montserrat-latin-600-normal.woff2'
GEOM = json.loads((Path(__file__).with_name('mark-geometry.json')).read_text())
OUT = ROOT / 'public/brand'
OUT.mkdir(parents=True, exist_ok=True)

NAVY = '#071B31'
BLUE = '#0868E8'
WHITE = '#FFFFFF'
MW, MH = GEOM['viewBox']
WORD_TRACK = -0.01
DESC_TRACK = 0.2
DESC_TEXT = 'REPUTATION INTELLIGENCE'


def mark(shield, check, x, y, height):
    s = height / MH
    return (
        f'<g transform="translate({x:.2f} {y:.2f}) scale({s:.5f})">'
        f'<path fill="{shield}" d="{GEOM["shield"]}"/>'
        f'<path fill="{check}" d="{GEOM["check"]}"/>'
        '</g>'
    )


class Face:
    def __init__(self, path):
        self.tt = TTFont(path)
        self.tt.flavor = None
        buf = io.BytesIO()
        self.tt.save(buf)
        self.hb_font = hb.Font(hb.Face(hb.Blob(buf.getvalue())))
        self.glyphs = self.tt.getGlyphSet()
        self.order = self.tt.getGlyphOrder()
        self.upem = self.tt['head'].unitsPerEm
        self.cap = self.tt['OS/2'].sCapHeight

    def cap_height(self, size):
        return self.cap * size / self.upem

    def paths(self, runs, size, tracking=0.0, x0=0.0, baseline=0.0):
        """runs: [(text, color)]. Returns (svg, advance width)."""
        text = ''.join(t for t, _ in runs)
        colors = [c for t, c in runs for _ in t]
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(self.hb_font, buf, {'kern': True, 'liga': False})
        scale = size / self.upem
        x = x0
        pieces = []
        n = len(buf.glyph_infos)
        for i, (info, pos) in enumerate(zip(buf.glyph_infos, buf.glyph_positions)):
            pen = SVGPathPen(self.glyphs, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
            tpen = TransformPen(pen, (scale, 0, 0, -scale, x + pos.x_offset * scale, baseline - pos.y_offset * scale))
            self.glyphs[self.order[info.codepoint]].draw(tpen)
            if pen.getCommands():
                pieces.append((colors[info.cluster], pen.getCommands()))
            x += pos.x_advance * scale + (tracking * size if i < n - 1 else 0)
        out, cur, acc = [], None, []
        for color, d in pieces:
            if color != cur and acc:
                out.append(f'<path fill="{cur}" d="{"".join(acc)}"/>')
                acc = []
            cur = color
            acc.append(d)
        if acc:
            out.append(f'<path fill="{cur}" d="{"".join(acc)}"/>')
        return ''.join(out), x - x0


WORD = Face(WORD_FONT)
DESC = Face(DESC_FONT)


def write(name, w, h, body, title):
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" width="{w:.0f}" height="{h:.0f}" role="img" aria-label="{title}">'
        f'<title>{title}</title>{body}</svg>\n'
    )
    (OUT / name).write_text(svg)
    print(f'{name:40s} {w:.0f}x{h:.0f}  {len(svg)} bytes')


def word_runs(navy, blue):
    return [('Protect', navy), ('My', blue), ('Brand', navy)]


def build(variant):
    navy, blue, rule = {
        'color': (NAVY, BLUE, BLUE),
        'reversed': (WHITE, BLUE, BLUE),
        'mono': (NAVY, NAVY, NAVY),
    }[variant]
    sfx = '' if variant == 'color' else f'-{variant}'
    shield, check = navy, blue

    # Mark only
    write(f'pmb-mark{sfx}.svg', MW, MH, mark(shield, check, 0, 0, MH), 'ProtectMyBrand')

    # Horizontal lockup: mark | wordmark over a descriptor fitted to its width
    size = 64
    cap = WORD.cap_height(size)
    _, ww = WORD.paths(word_runs(navy, blue), size, WORD_TRACK)
    _, dw10 = DESC.paths([(DESC_TEXT, navy)], 10, DESC_TRACK)
    dsize = 10 * ww / dw10
    dcap = DESC.cap_height(dsize)
    mark_h = 118
    mark_w = mark_h * MW / MH
    gap = 22
    tx = mark_w + gap
    block = cap + 22 + dcap  # wordmark caps, gap, descriptor caps
    top = (mark_h - block) / 2
    wbase = top + cap
    dbase = wbase + 22 + dcap
    word, _ = WORD.paths(word_runs(navy, blue), size, WORD_TRACK, x0=tx, baseline=wbase)
    desc, _ = DESC.paths([(DESC_TEXT, navy)], dsize, DESC_TRACK, x0=tx, baseline=dbase)
    write(f'pmb-logo-horizontal{sfx}.svg', tx + ww + 2, mark_h, mark(shield, check, 0, 0, mark_h) + word + desc,
          'ProtectMyBrand, Reputation Intelligence')

    # Compact horizontal (no descriptor): headers and small sizes
    if variant in ('color', 'reversed'):
        mh = 84
        mw = mh * MW / MH
        tx2 = mw + 18
        wb = (mh + cap) / 2
        wordc, _ = WORD.paths(word_runs(navy, blue), size, WORD_TRACK, x0=tx2, baseline=wb)
        write(f'pmb-logo-horizontal-compact{sfx}.svg', tx2 + ww + 2, mh, mark(shield, check, 0, 0, mh) + wordc, 'ProtectMyBrand')

    if variant == 'color':
        wo, _ = WORD.paths(word_runs(navy, blue), size, WORD_TRACK, x0=1, baseline=cap + 1)
        write('pmb-wordmark.svg', ww + 2, cap + 18, wo, 'ProtectMyBrand')

    # Stacked lockup (as in the concept): mark, wordmark, ruled descriptor
    ssize = 96
    scap = WORD.cap_height(ssize)
    _, sww = WORD.paths(word_runs(navy, blue), ssize, WORD_TRACK)
    # As in the concept: descriptor about 77% of the wordmark width; rules fill the rest.
    _, sdw10 = DESC.paths([(DESC_TEXT, navy)], 10, DESC_TRACK)
    sdsize = 10 * 0.77 * sww / sdw10
    _, sdw = DESC.paths([(DESC_TEXT, navy)], sdsize, DESC_TRACK)
    sdcap = DESC.cap_height(sdsize)
    rule_gap = 20
    rule_len = (sww - sdw) / 2 - rule_gap
    width = sww + 4
    cx = width / 2
    smh = 300
    smw = smh * MW / MH
    wbase = smh + 44 + scap
    dbase = wbase + 46 + sdcap
    sword, _ = WORD.paths(word_runs(navy, blue), ssize, WORD_TRACK, x0=cx - sww / 2, baseline=wbase)
    sdesc, _ = DESC.paths([(DESC_TEXT, navy)], sdsize, DESC_TRACK, x0=cx - sdw / 2, baseline=dbase)
    ry = dbase - sdcap / 2 - 2
    rules = (
        f'<rect x="{cx - sdw / 2 - rule_gap - rule_len:.2f}" y="{ry:.2f}" width="{rule_len:.2f}" height="4" fill="{rule}"/>'
        f'<rect x="{cx + sdw / 2 + rule_gap:.2f}" y="{ry:.2f}" width="{rule_len:.2f}" height="4" fill="{rule}"/>'
    )
    write(f'pmb-logo-stacked{sfx}.svg', width, dbase + 6,
          mark(shield, check, cx - smw / 2, 0, smh) + sword + rules + sdesc, 'ProtectMyBrand, Reputation Intelligence')


for v in ('color', 'reversed', 'mono'):
    build(v)

# Favicon: shield only on a white tile, readable at 16 px.
fav_h = 86
fav_w = fav_h * MW / MH
(ROOT / 'public/favicon.svg').write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
    '<rect width="100" height="100" rx="22" fill="#FFFFFF"/>'
    + mark(NAVY, BLUE, (100 - fav_w) / 2, (100 - fav_h) / 2, fav_h)
    + '</svg>\n'
)
print('favicon.svg written')
