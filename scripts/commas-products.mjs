// Map Commas products to our plans: lists the products through the Commas API and
// matches each product's checkout link to a plan's checkoutUrl in src/data/pricing.ts
// (by link ID). The API's `checkout_url` is the commas.com/checkout/<id> link the site
// uses; `payment_link` is a short fanbasis.com link built from the product ID, so it
// is only a fallback. Writes commas/products.json, which the webhook uses to name the plan.
// Reports plans with no Commas product and products with no plan.
//
// Run: node scripts/commas-products.mjs [--write]
// Env: COMMAS_API_KEY (sent as x-api-key; in a cloud session the network proxy
// supplies the saved key, so any placeholder works).

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const BASE = process.env.COMMAS_API_BASE || 'https://www.fanbasis.com/public-api';
const key = process.env.COMMAS_API_KEY || 'set-by-proxy';

async function get(path) {
  const res = await fetch(BASE + path, { headers: { 'x-api-key': key, Accept: 'application/json' } });
  const text = await res.text();
  if (!res.ok) throw new Error(`GET ${path} -> ${res.status} ${text.slice(0, 200)}`);
  return JSON.parse(text);
}

const linkId = (url) => String(url || '').replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop();

// Plans with a Commas checkout link, read from the pricing file.
const pricing = readFileSync(new URL('../src/data/pricing.ts', import.meta.url), 'utf8');
const plans = [...pricing.matchAll(/name:\s*'([^']+)'[^\n]*?checkoutUrl:\s*'([^']+)'/g)].map(([, name, url]) => ({ name, url, id: linkId(url) }));

const products = [];
for (let page = 1; page < 50; page++) {
  const body = await get(`/products?page=${page}&per_page=100`);
  const list = body?.data?.data ?? [];
  products.push(...list);
  if (!body?.data?.next_page_url || !list.length) break;
}

const map = {};
console.log(`Commas products: ${products.length}`);
for (const p of products) {
  const link = linkId(p.checkout_url || p.payment_link);
  const plan = plans.find((pl) => pl.id && pl.id === link);
  console.log(`${plan ? 'OK ' : '-- '} ${p.id}  $${p.price}  ${p.title}${p.internal_name ? ` (${p.internal_name})` : ''}  link ${link}${plan ? `  -> ${plan.name}` : ''}`);
  if (plan) map[p.id] = { plan: plan.name, title: p.title, price: p.price, link };
}
const missing = plans.filter((pl) => !Object.values(map).some((m) => m.plan === pl.name));
if (missing.length) console.log(`\nPlans on the site with no matching Commas product: ${missing.map((m) => `${m.name} (${m.id})`).join(', ')}`);
for (const m of Object.values(map)) {
  const site = plans.find((pl) => pl.name === m.plan);
  const sitePrice = Number((pricing.match(new RegExp(`name:\\s*'${m.plan.replace(/[+]/g, '\\+')}'[^\\n]*?price:\\s*'\\$([\\d,]+)'`)) || [])[1]?.replace(/,/g, ''));
  if (site && Number.isFinite(sitePrice) && Number(m.price) !== sitePrice) console.log(`PRICE DIFFERS: ${m.plan} is $${sitePrice} on the site, $${m.price} in Commas`);
}

if (process.argv.includes('--write')) {
  mkdirSync(new URL('../commas/', import.meta.url), { recursive: true });
  // Keep products no longer on the site (e.g. the 3 Dec 2026 set): reports already sent
  // link to them and they still take payments, so their sales must still name the plan.
  const file = new URL('../commas/products.json', import.meta.url);
  let kept = {};
  try { kept = JSON.parse(readFileSync(file, 'utf8')).products || {}; } catch { kept = {}; }
  for (const [id, entry] of Object.entries(kept)) if (!map[id]) kept[id] = { ...entry, onSite: false };
  const all = { ...kept, ...map };
  writeFileSync(file, `${JSON.stringify({ updated: new Date().toISOString().slice(0, 10), products: all }, null, 2)}\n`);
  console.log(`\nWrote commas/products.json (${Object.keys(map).length} on the site, ${Object.keys(all).length - Object.keys(map).length} older ones kept).`);
}
