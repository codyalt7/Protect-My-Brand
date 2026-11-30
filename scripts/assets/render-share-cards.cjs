// Share cards (Open Graph / X): the image people see when a link is pasted into
// iMessage, Slack, LinkedIn, Facebook, X or WhatsApp. 1200x630, safe margins for
// X's 2:1 crop. Nothing sits in the bottom-left corner, where X overlays the domain. Versioned file names so apps that cached the old site fetch these.
// Run: node scripts/assets/render-share-cards.cjs   (from the repo root)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../..');
const b64 = (p) => fs.readFileSync(path.join(root, p)).toString('base64');
const font = b64('public/fonts/inter-latin-var.woff2');
const logo = `data:image/svg+xml;base64,${b64('public/brand/pmb-logo-horizontal.svg')}`;
const base = `@font-face{font-family:I;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}*{margin:0;box-sizing:border-box}body{font-family:I,sans-serif;-webkit-font-smoothing:antialiased}`;
const frame = (inner, extra = '') => `<!doctype html><html><head><style>${base}
body{width:1200px;height:630px;background:#fff;color:#07111D;position:relative;overflow:hidden}
.wrap{position:absolute;inset:0;padding:84px 96px 76px;display:flex;flex-direction:column;justify-content:space-between}
.logo{height:84px;width:auto;align-self:flex-start}
h1{font-size:82px;line-height:1.02;letter-spacing:-0.045em;font-weight:660;color:#071B31}
h1 span{color:#0868E8}
.foot{display:flex;justify-content:flex-end;align-items:center;font-size:25px;color:#475569;border-top:1px solid #E3EAF2;padding-top:26px}
.sub{margin-top:22px;font-size:30px;line-height:1.3;color:#334155;letter-spacing:-0.01em}
.foot b{color:#0868E8;font-weight:620}
${extra}</style></head><body><div class="wrap">${inner}</div></body></html>`;

const CARDS = {
  // Home and every page without its own card.
  'public/share/pmb-home-v2.png': frame(`
<img class="logo" src="${logo}" alt="">
<div><h1>Be Found. Be Trusted.<br><span>Be Protected.</span></h1>
<p class="sub">Repair · Protect · Build · Crisis</p></div>
<div class="foot"><b>Free Digital Presence &amp; Reputation Audit</b></div>`),
  // The free audit link, the one shared most.
  'public/share/pmb-free-audit-v2.png': frame(`
<img class="logo" src="${logo}" alt="">
<div><h1 style="font-size:76px">What do people find<br>when they <span>search you?</span></h1>
<p class="sub">Google results and AI answers, checked and verified.<br>Private report. No sales call.</p></div>
<div class="foot"><b>Free Digital Presence &amp; Reputation Audit</b></div>`),
};

(async () => {
  fs.mkdirSync(path.join(root, 'public/share'), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const [file, html] of Object.entries(CARDS)) {
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(root, file) });
    console.log('wrote', file);
  }
  await browser.close();
})();
