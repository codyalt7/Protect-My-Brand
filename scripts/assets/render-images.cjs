// Renders raster brand assets from the SVG logo set (run build-logo.py first):
//   public/og.png (1200x630), public/apple-touch-icon.png (180x180),
//   public/brand/pmb-mark-512.png, public/brand/pmb-logo-email.png (email header),
//   and PNGs used to build public/favicon.ico.
// Run: node scripts/assets/render-images.cjs   (from the repo root)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '../..');
const b64 = (p) => fs.readFileSync(path.join(root, p)).toString('base64');
const font = b64('public/fonts/inter-latin-var.woff2');
const logo = `data:image/svg+xml;base64,${b64('public/brand/pmb-logo-horizontal.svg')}`;
const mark = `data:image/svg+xml;base64,${b64('public/brand/pmb-mark.svg')}`;
const base = `@font-face{font-family:I;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}*{margin:0;box-sizing:border-box}body{font-family:I,sans-serif;-webkit-font-smoothing:antialiased}`;

const og = `<!doctype html><html><head><style>${base}
body{width:1200px;height:630px;background:#fff;color:#07111D;position:relative;overflow:hidden}
.wrap{position:absolute;inset:0;padding:84px 96px 76px;display:flex;flex-direction:column;justify-content:space-between}
.logo{height:84px;width:auto;align-self:flex-start}
h1{font-size:82px;line-height:1.02;letter-spacing:-0.045em;font-weight:660;color:#071B31}
h1 span{color:#0868E8}
.foot{display:flex;justify-content:space-between;align-items:center;font-size:25px;color:#475569;border-top:1px solid #E3EAF2;padding-top:26px}
.foot b{color:#0868E8;font-weight:620}
</style></head><body><div class="wrap">
<img class="logo" src="${logo}" alt="">
<h1>Be Found. Be Trusted.<br><span>Be Protected.</span></h1>
<div class="foot"><span>Repair · Protect · Build · Crisis</span><b>Free Digital Presence &amp; Reputation Audit</b></div>
</div></body></html>`;

const tile = (size, pad, bg) => `<!doctype html><html><head><style>${base}body{width:${size}px;height:${size}px;background:${bg};display:grid;place-items:center}img{width:${size - pad * 2}px;height:${size - pad * 2}px}</style></head><body><img src="${mark}" alt=""></body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(og, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, 'public/og.png') });

  const shots = [
    ['public/apple-touch-icon.png', 180, 22, '#FFFFFF'],
    ['public/brand/pmb-mark-512.png', 512, 56, '#FFFFFF'],
  ];
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'pmb-ico-'));
  for (const s of [16, 32, 48]) shots.push([path.join(tmp, `fav-${s}.png`), s, s <= 16 ? 0 : Math.round(s * 0.04), '#FFFFFF']);
  for (const [out, size, pad, bg] of shots) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(tile(size, pad, bg), { waitUntil: 'load' });
    await page.screenshot({ path: path.isAbsolute(out) ? out : path.join(root, out), omitBackground: false });
  }

  // Email logo: email clients (Gmail) do not show SVG. 3x of the 165x28 slot.
  await page.setViewportSize({ width: 495, height: 84 });
  await page.setContent(`<!doctype html><html><head><style>*{margin:0}body{width:495px;height:84px;background:#fff}img{display:block;width:495px;height:84px}</style></head><body><img src="${logo}" alt=""></body></html>`, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(root, 'public/brand/pmb-logo-email.png') });
  await browser.close();

  // Pack the favicon sizes into one .ico with Pillow.
  execFileSync('python3', ['-c', `
from PIL import Image
imgs=[Image.open('${tmp}/fav-%d.png' % s).convert('RGBA') for s in (48,32,16)]
imgs[0].save('${path.join(root, 'public/favicon.ico')}', sizes=[(16,16),(32,32),(48,48)], append_images=imgs[1:])
`]);
  console.log('og.png, apple-touch-icon.png, pmb-mark-512.png, favicon.ico written');
})();
