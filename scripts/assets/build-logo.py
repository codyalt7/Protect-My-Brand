"""Builds the ProtectMyBrand logo set as clean, flat SVG (approved direction 01).

Outputs to public/brand/:
  pmb-mark.svg                    shield + check, full color
  pmb-mark-reversed.svg           for dark backgrounds
  pmb-mark-mono.svg               one color (navy)
  pmb-logo-horizontal[-reversed|-mono].svg   mark + wordmark + descriptor
  pmb-logo-horizontal-compact.svg mark + wordmark, no descriptor (small sizes)
  pmb-logo-stacked[-reversed|-mono].svg      mark over wordmark, ruled descriptor
  pmb-wordmark.svg                wordmark only

The wordmark and descriptor are converted to outlines from the site's own
Inter variable font (public/fonts), so the files need no installed fonts.
No gradients, shadows, or registration mark (trademark not cleared).

Run (needs fonttools + uharfbuzz):  python scripts/assets/build-logo.py
"""
from pathlib import Path
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / 'public/fonts/inter-latin-var.woff2'
OUT = ROOT / 'public/brand'
OUT.mkdir(parents=True, exist_ok=True)

NAVY = '#071B31'
BLUE = '#0868E8'
WHITE = '#FFFFFF'

# ---- The mark (100 x 100 design grid) -------------------------------------
# Shield outline with an opening on the upper right; the check breaks out of it.
SHIELD = 'M80 20 L48 8.5 L16 20 V46 C16 69 29 84.5 48 93.5 C67 84.5 80 69 80 46 V41'
CHECK = 'M28.5 49 L46 66.5 L93 13.5'
SHIELD_W = 8.5
CHECK_W = 12


def mark(shield=NAVY, check=BLUE, x=0, y=0, size=100):
    s = size / 100
    return (
        f'<g transform="translate({x:.2f} {y:.2f}) scale({s:.4f})">'
        f'<path d="{SHIELD}" fill="none" stroke="{shield}" stroke-width="{SHIELD_W}" stroke-linejoin="miter" stroke-miterlimit="10" stroke-linecap="butt"/>'
        f'<path d="{CHECK}" fill="none" stroke="{check}" stroke-width="{CHECK_W}" stroke-linejoin="miter" stroke-miterlimit="10" stroke-linecap="butt"/>'
        '</g>'
    )


# ---- Text to outlines -------------------------------------------------------
def load(wght, opsz):
    font = TTFont(FONT)
    return instantiateVariableFont(font, {'wght': wght, 'opsz': opsz}, inplace=False)


_TTF = None


def ttf_bytes():
    # HarfBuzz cannot read WOFF2, so decompress once to plain TrueType.
    global _TTF
    if _TTF is None:
        import io
        font = TTFont(FONT)
        font.flavor = None
        out = io.BytesIO()
        font.save(out)
        _TTF = out.getvalue()
    return _TTF


def shape(text, wght, opsz):
    blob = hb.Blob(ttf_bytes())
    face = hb.Face(blob)
    font = hb.Font(face)
    font.set_variations({'wght': wght, 'opsz': opsz})
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf, {'kern': True, 'liga': True})
    return buf.glyph_infos, buf.glyph_positions


def text_paths(runs, wght, opsz, size, tracking=0.0, x0=0.0, baseline=0.0):
    """runs: list of (text, color). Returns (svg, width). tracking in em."""
    tt = load(wght, opsz)
    upem = tt['head'].unitsPerEm
    glyph_set = tt.getGlyphSet()
    order = tt.getGlyphOrder()
    scale = size / upem
    x = x0
    parts = []
    full = ''.join(t for t, _ in runs)
    infos, positions = shape(full, wght, opsz)
    colors = []
    for text, color in runs:
        colors += [color] * len(text)
    for i, (info, pos) in enumerate(zip(infos, positions)):
        name = order[info.codepoint]
        pen = SVGPathPen(glyph_set)
        tpen = TransformPen(pen, (scale, 0, 0, -scale, x + pos.x_offset * scale, baseline - pos.y_offset * scale))
        glyph_set[name].draw(tpen)
        d = pen.getCommands()
        if d:
            parts.append((colors[info.cluster], d))
        x += pos.x_advance * scale + (tracking * size if i < len(infos) - 1 else 0)
    # Merge consecutive same-color glyphs into one path.
    svg, current, buf = [], None, []
    for color, d in parts:
        if color != current and buf:
            svg.append(f'<path fill="{current}" d="{" ".join(buf)}"/>')
            buf = []
        current = color
        buf.append(d)
    if buf:
        svg.append(f'<path fill="{current}" d="{" ".join(buf)}"/>')
    return ''.join(svg), x - x0


def cap_height(wght, opsz, size):
    tt = load(wght, opsz)
    return tt['OS/2'].sCapHeight * size / tt['head'].unitsPerEm


def write(name, w, h, body, title):
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" width="{w:.0f}" height="{h:.0f}" role="img" aria-label="{title}">'
        f'<title>{title}</title>{body}</svg>\n'
    )
    (OUT / name).write_text(svg)
    print(f'{name:38s} {w:.0f}x{h:.0f}  {len(svg)} bytes')


WORD_W, WORD_O = 800, 32
DESC_W, DESC_O = 600, 14


def word_runs(navy, blue):
    return [('Protect', navy), ('My', blue), ('Brand', navy)]


def build(variant):
    if variant == 'color':
        navy, blue, rule = NAVY, BLUE, BLUE
    elif variant == 'reversed':
        navy, blue, rule = WHITE, BLUE, BLUE
    else:  # mono
        navy, blue, rule = NAVY, NAVY, NAVY
    suffix = '' if variant == 'color' else f'-{variant}'
    shield = navy
    check = blue

    # Mark only
    write(f'pmb-mark{suffix}.svg', 100, 100, mark(shield, check), 'ProtectMyBrand')

    # Horizontal: mark | wordmark over descriptor
    size = 64
    cap = cap_height(WORD_W, WORD_O, size)
    word, ww = text_paths(word_runs(navy, blue), WORD_W, WORD_O, size, tracking=-0.025, x0=0, baseline=0)
    # Fit the descriptor to the wordmark width by scaling its size at fixed tracking.
    desc_track = 0.3
    probe, dw1 = text_paths([('REPUTATION INTELLIGENCE', navy)], DESC_W, DESC_O, 10, tracking=desc_track)
    desc_size = 10 * ww / dw1
    mark_size = 104
    gap = 26
    tx = mark_size + gap
    word_base = 58
    desc_base = word_base + 24 + cap_height(DESC_W, DESC_O, desc_size)
    word, ww = text_paths(word_runs(navy, blue), WORD_W, WORD_O, size, tracking=-0.025, x0=tx, baseline=word_base)
    desc, dw = text_paths([('REPUTATION INTELLIGENCE', navy)], DESC_W, DESC_O, desc_size, tracking=desc_track, x0=tx, baseline=desc_base)
    width = tx + ww + 2
    height = max(104, desc_base + 4)
    body = mark(shield, check, 0, 0, mark_size) + word + desc
    write(f'pmb-logo-horizontal{suffix}.svg', width, height, body, 'ProtectMyBrand, Reputation Intelligence')

    if variant == 'color':
        # Compact horizontal (no descriptor) for headers and small sizes
        word_c, wwc = text_paths(word_runs(navy, blue), WORD_W, WORD_O, size, tracking=-0.025, x0=96, baseline=66)
        write('pmb-logo-horizontal-compact.svg', 96 + wwc + 2, 96, mark(shield, check, 0, 0, 92) + word_c, 'ProtectMyBrand')
        word_only, wwo = text_paths(word_runs(navy, blue), WORD_W, WORD_O, size, tracking=-0.025, x0=0, baseline=cap + 2)
        write('pmb-wordmark.svg', wwo + 2, cap + 16, word_only, 'ProtectMyBrand')

    # Stacked: mark over wordmark, descriptor between rules
    s_size = 72
    s_word, sww = text_paths(word_runs(navy, blue), WORD_W, WORD_O, s_size, tracking=-0.025)
    s_desc_size = 18
    s_desc, sdw = text_paths([('REPUTATION INTELLIGENCE', navy)], DESC_W, DESC_O, s_desc_size, tracking=0.3)
    rule_len, rule_gap = 64, 18
    width = max(sww, sdw + 2 * (rule_len + rule_gap)) + 8
    cx = width / 2
    m_size = 200
    m_top = 0
    word_base = m_size + 82
    desc_base = word_base + 50
    s_word, _ = text_paths(word_runs(navy, blue), WORD_W, WORD_O, s_size, tracking=-0.025, x0=cx - sww / 2, baseline=word_base)
    s_desc, _ = text_paths([('REPUTATION INTELLIGENCE', navy)], DESC_W, DESC_O, s_desc_size, tracking=0.3, x0=cx - sdw / 2, baseline=desc_base)
    rule_y = desc_base - cap_height(DESC_W, DESC_O, s_desc_size) / 2
    rules = (
        f'<rect x="{cx - sdw / 2 - rule_gap - rule_len:.2f}" y="{rule_y - 1.75:.2f}" width="{rule_len}" height="3.5" fill="{rule}"/>'
        f'<rect x="{cx + sdw / 2 + rule_gap:.2f}" y="{rule_y - 1.75:.2f}" width="{rule_len}" height="3.5" fill="{rule}"/>'
    )
    height = desc_base + 8
    body = mark(shield, check, cx - m_size / 2 - 4, m_top, m_size) + s_word + rules + s_desc
    write(f'pmb-logo-stacked{suffix}.svg', width, height, body, 'ProtectMyBrand, Reputation Intelligence')


for v in ('color', 'reversed', 'mono'):
    build(v)

# Favicon (shield only) on a white tile, readable at 16 px.
fav = (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
    '<rect width="100" height="100" rx="22" fill="#FFFFFF"/>'
    + mark(NAVY, BLUE, 2, 4, 92)
    + '</svg>\n'
)
(ROOT / 'public/favicon.svg').write_text(fav)
print('favicon.svg written')
