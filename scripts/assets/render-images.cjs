// Renders og.png (1200x630) and apple-touch-icon.png (180x180) with Playwright.
// Run: node scripts/assets/render-images.cjs   (from the repo root)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '../..');
const font = fs.readFileSync(path.join(root, 'public/fonts/inter-latin-var.woff2')).toString('base64');
const shield = `<svg viewBox="0 0 24 28" xmlns="http://www.w3.org/2000/svg"><path d="M12 1.6 21.4 5.2v7.4c0 6.3-3.9 11-9.4 13.8C6.5 23.6 2.6 18.9 2.6 12.6V5.2Z" fill="#1764d0"/><path d="m7.9 13.6 2.9 2.9 5.5-6.2" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const base = `@font-face{font-family:I;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}*{margin:0;box-sizing:border-box}body{font-family:I,sans-serif;-webkit-font-smoothing:antialiased}`;
const og = `<!doctype html><html><head><style>${base}
body{width:1200px;height:630px;background:#fff;color:#07111d;position:relative;overflow:hidden}
.wrap{position:absolute;inset:0;padding:88px 96px;display:flex;flex-direction:column;justify-content:space-between}
.brand{display:flex;align-items:center;gap:18px;font-size:34px;font-weight:640;letter-spacing:-0.02em}
.brand svg{width:44px;height:50px}
h1{font-size:76px;line-height:1.04;letter-spacing:-0.045em;font-weight:640;max-width:900px}
.foot{display:flex;justify-content:space-between;align-items:center;font-size:24px;color:#4a5a6a;border-top:1px solid #e3eaf2;padding-top:28px}
.foot b{color:#1764d0;font-weight:600}
.edge{position:absolute;right:-120px;top:-120px;width:520px;height:520px;border-radius:50%;background:radial-gradient(circle at center,#edf3fd 0,#fff 70%)}
</style></head><body><div class="edge"></div><div class="wrap">
<div class="brand">${shield}<span>Protect My Brand</span></div>
<h1>Your name, fixed and built in Google and AI search.</h1>
<div class="foot"><span>Repair · Protect · Build · Crisis</span><b>Start with a free scan</b></div>
</div></body></html>`;
const icon = `<!doctype html><html><head><style>${base}body{width:180px;height:180px;background:#07111d;display:grid;place-items:center}svg{width:104px;height:121px}</style></head><body>${shield}</body></html>`;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(og, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, 'public/og.png') });
  await page.setViewportSize({ width: 180, height: 180 });
  await page.setContent(icon, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(root, 'public/apple-touch-icon.png') });
  await browser.close();
  console.log('ok');
})();
