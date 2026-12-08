// Create one Commas checkout product per plan with a checkout link in src/data/pricing.ts,
// read each one back, and check what the buyer is charged today and every 30 days.
//
//   node scripts/commas-create-products.mjs                 dry run: print what would be created
//   node scripts/commas-create-products.mjs --create [names]  create (all plans, or only the named ones)
//   node scripts/commas-create-products.mjs --apply <file>  point pricing.ts at the links in a results file
//
// Why new products (8 Dec 2026): Commas cannot edit a product's price, billing or redirect.
// - Every product sends the buyer to /welcome?plan=<slug> after paying (success_url), so the
//   sale is recorded in GA4 and can count as a Google Ads conversion.
// - A setup fee is charged together with the first month on day one: initial_fee = setup +
//   monthly price, covering the first 30 days (initial_fee_days), then the monthly price
//   every 30 days. The Dec 3 products charged only the setup on day one.
// Old products are NOT deleted: reports already sent link to them, and they still work.
//
// Env: COMMAS_API_KEY (x-api-key; in a cloud session the network proxy supplies the key, so
// run with NODE_USE_ENV_PROXY=1 and any placeholder).

import { readFileSync, writeFileSync } from 'node:fs';

const BASE = process.env.COMMAS_API_BASE || 'https://www.fanbasis.com/public-api';
const CHECKOUT_DATA = 'https://www.fanbasis.com/api/payments/checkout/';
const KEY = process.env.COMMAS_API_KEY || 'set-by-proxy';
const SITE = 'https://www.protectmybrand.com';
const pricingPath = new URL('../src/data/pricing.ts', import.meta.url);

export const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const dollars = (s) => Number(String(s).replace(/[^0-9.]/g, ''));

/** Plans with a checkout link, with the Commas settings they need. */
export function plansFrom(source) {
  return [...source.matchAll(/\{ service: '([^']+)', name: '([^']+)', checkoutUrl: '([^']+)'[^\n]*?price: '([^']+)', per: ([^,]+), setup: '([^']+)'/g)]
    .map(([, service, name, url, price, per, setup]) => {
      const monthly = dollars(price);
      const oneTime = /one-time/.test(per);
      const setupFee = /^\$[\d,]+ setup$/.test(setup) ? dollars(setup) : 0;
      return { service, name, slug: slug(name), oldUrl: url, monthly, oneTime, setupFee, firstCharge: monthly + setupFee };
    });
}

export function createBody(plan) {
  const body = {
    product: { title: plan.name },
    amount_cents: Math.round(plan.monthly * 100),
    type: plan.oneTime ? 'onetime_reusable' : 'subscription',
    metadata: { plan: plan.slug },
    success_url: `${SITE}/welcome?plan=${plan.slug}`,
  };
  if (!plan.oneTime) {
    body.subscription = { frequency_days: 30 };
    if (plan.setupFee) Object.assign(body.subscription, { initial_fee: plan.firstCharge, initial_fee_days: 30 });
  }
  return body;
}

async function api(method, path, body) {
  const res = await fetch(BASE + path, { method, headers: { 'x-api-key': KEY, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

const linkId = (url) => String(url || '').replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop();

/** What the checkout page itself will charge: today, and every 30 days after. */
async function checkoutCharges(link) {
  const res = await fetch(CHECKOUT_DATA + link, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`checkout data ${link} -> ${res.status}`);
  const b = (await res.json())?.data?.billing ?? {};
  return { today: Number(b.total_chargeable_amount), recurring: b.recurring_subtotal_details ? Number(b.recurring_subtotal_details.recurring_total) : null, every: b.recurring_subtotal_details?.payment_frequency ?? null };
}

async function create(plans) {
  const results = [];
  for (const plan of plans) {
    const made = await api('POST', '/checkout-sessions', createBody(plan));
    const id = made?.data?.id ?? made?.data?.checkout_session_id ?? made?.data?.hashid;
    const back = await api('GET', `/checkout-sessions/${id}`);
    const url = back?.data?.checkout_url;
    const charges = await checkoutCharges(linkId(url));
    const ok = charges.today === plan.firstCharge && (plan.oneTime ? !charges.recurring : charges.recurring === plan.monthly && Number(charges.every) === 30) && back?.data?.success_url === createBody(plan).success_url;
    results.push({ name: plan.name, slug: plan.slug, id, url, oldUrl: plan.oldUrl, expected: { today: plan.firstCharge, recurring: plan.oneTime ? null : plan.monthly }, charges, ok });
    console.log(`${ok ? 'OK  ' : 'BAD '} ${plan.name}: ${url}  today $${charges.today}${charges.recurring ? `, then $${charges.recurring} every ${charges.every} days` : ''}`);
  }
  return results;
}

function apply(results) {
  let source = readFileSync(pricingPath, 'utf8');
  for (const r of results) {
    if (!r.ok) { console.log(`skip ${r.name}: did not check out`); continue; }
    if (!source.includes(`checkoutUrl: '${r.oldUrl}'`)) { console.log(`skip ${r.name}: old link not found`); continue; }
    source = source.replace(`checkoutUrl: '${r.oldUrl}'`, `checkoutUrl: '${r.url}'`);
    console.log(`${r.name}: ${r.oldUrl} -> ${r.url}`);
  }
  writeFileSync(pricingPath, source);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const plans = plansFrom(readFileSync(pricingPath, 'utf8'));
  if (args[0] === '--apply') {
    apply(JSON.parse(readFileSync(args[1], 'utf8')));
  } else if (args[0] === '--create') {
    const only = args.slice(1);
    const chosen = only.length ? plans.filter((p) => only.includes(p.name) || only.includes(p.slug)) : plans;
    const results = await create(chosen);
    const out = `commas-created-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
    writeFileSync(out, `${JSON.stringify(results, null, 2)}\n`);
    console.log(`\nSaved ${out}. ${results.filter((r) => !r.ok).length} did not check out.`);
  } else {
    for (const p of plans) console.log(p.name, JSON.stringify(createBody(p)));
  }
}
