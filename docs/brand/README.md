# ProtectMyBrand brand kit

Approved identity direction 01 (see [`../master-brief.md`](../master-brief.md) and the concept in [`approved-concept-01.png`](approved-concept-01.png)).

> **How the master was made:** the shield and check were traced from the approved concept image (`scripts/assets/trace-mark.py`). They were then rebuilt as straight lines and single smooth curves on the measured points (`scripts/assets/mark-geometry.json`), so the geometry matches the concept without its raster wobble or gradients. The wordmark is set in **Montserrat ExtraBold** and the descriptor in **Montserrat SemiBold**, the closest open-licensed match to the concept's lettering (SIL OFL), and both are converted to outlines.
>
> **Trademark:** this artwork is the approved visual concept redrawn as clean vectors. It is **not** a trademark-cleared master. No ® or ™ appears anywhere; add one only after registration is confirmed.

## Names

| Use | Text |
|---|---|
| Wordmark | **ProtectMyBrand** (one word; "My" in royal blue) |
| Descriptor | **REPUTATION INTELLIGENCE** (all caps, tracked) |
| Legal name | Protect My Brand LLC |
| Organization name in schema and prose | Protect My Brand (alternate name: ProtectMyBrand) |
| Locked tagline (footer, Home `<title>`, Home `og:title`) | Protect My Brand: your name, fixed and built in Google and AI search. |
| Hero | Be Found. Be Trusted. Be Protected. |
| Lead magnet / CTA | Free Digital Presence & Reputation Audit / Get My Free Audit |

## Files (`public/brand/`)

| File | Use |
|---|---|
| `pmb-mark.svg` | Shield and check alone. App icons, social avatars, favicons. |
| `pmb-logo-horizontal.svg` | Default lockup with descriptor. Documents, OG images, email signatures. |
| `pmb-logo-horizontal-compact.svg` (+ `-reversed`) | No descriptor. Website header, and anywhere below about 300 px wide. |
| `pmb-logo-stacked.svg` | Centered lockup with ruled descriptor. Covers, square spaces. |
| `*-reversed.svg` | On midnight navy or other dark, flat backgrounds. |
| `*-mono.svg` | One color (navy) for single-color printing, stamps, embossing. |
| `pmb-wordmark.svg` | Wordmark only, for tight horizontal spaces. |
| `pmb-mark-512.png` | Raster mark for platforms that need PNG (schema logo, profiles). |

Site icons: `public/favicon.svg`, `public/favicon.ico` (16/32/48), `public/apple-touch-icon.png` (180). OG image: `public/og.png` (1200×630).

Regenerate everything from code (do not edit the SVGs by hand):

```bash
npm install                              # provides @fontsource/montserrat (dev dependency)
python scripts/assets/build-logo.py      # needs: pip install fonttools brotli uharfbuzz
# optional, only to re-measure from the concept: pip install numpy pillow potracer
python scripts/assets/trace-mark.py      # writes mark-paths.json (raw trace for reference)
node scripts/assets/render-images.cjs    # og.png, apple-touch-icon.png, favicon.ico, mark PNG
```

On the website the header shows `pmb-logo-horizontal-compact.svg` inlined, and the footer shows `pmb-logo-horizontal.svg` as an image (`src/components/Logo.astro`). The site's body and heading type stays Inter (master brief §02). The logo artwork is the only place Montserrat appears, and only as outlines, so the site never downloads a second font.

## Color

| Token | Hex | Use |
|---|---|---|
| Midnight navy | `#071B31` | Shield, wordmark, headings, dark bands |
| Royal blue | `#0868E8` | Check, "My", buttons, links, focus (5.05:1 on white) |
| Ink | `#07111D` | Body text |
| Slate | `#475569` | Secondary text (7.58:1 on white) |
| White | `#FFFFFF` | Paper |
| Border | `#E3EAF2` | Hairlines |
| Soft white | `#F7F9FC` | Tinted sections |

Flat color only. No gradients, glows, or shadows in production artwork.

## Rules

- **Clear space:** at least the width of the check's short arm on every side (about 25% of the mark's height).
- **Minimum sizes:** mark 16 px; compact lockup 150 px wide (20 px tall); descriptor lockups 280 px wide (about 48 px tall). Below that, drop the descriptor rather than shrink it.
- **Don't:** stretch or skew, recolor outside the palette, add effects, put the logo on busy photos, use the laurel variant, or add a registration mark before it is confirmed.
- **Photography:** real, consented photography and report captures only. Label any illustrative report preview as a sample. No fake stars, badges, logos, or results.
