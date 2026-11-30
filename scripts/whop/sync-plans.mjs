#!/usr/bin/env node
// Create the Whop products and plans that match /pricing (dist/plans.json, built
// from src/data/pricing.ts). Idempotent: plans are matched by metadata.pmb_plan,
// so running it again only creates what is missing.
//
//   node scripts/whop/sync-plans.mjs              # sandbox (default, no real money)
//   node scripts/whop/sync-plans.mjs --production # live Whop; needs WHOP_CONFIRM_PRODUCTION=yes
//
// Writes whop/plans.<env>.json: plan name -> { plan_id, purchase_url, product_id }.
// The API key is never read here: requests carry a placeholder Authorization header
// and this environment's network proxy injects the real key (WHOP_API_KEY works too).

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const production = process.argv.includes('--production');
if (production && process.env.WHOP_CONFIRM_PRODUCTION !== 'yes') {
  console.error('Refusing to touch live Whop without WHOP_CONFIRM_PRODUCTION=yes');
  process.exit(2);
}
const ENV = production ? 'production' : 'sandbox';
const BASE = production ? 'https://api.whop.com/api/v1' : 'https://sandbox-api.whop.com/api/v1';
const HEADERS = {
  Authorization: `Bearer ${process.env.WHOP_API_KEY || 'proxy-injected'}`,
  'Api-Version-Date': '2026-11-04-1',
  'Content-Type': 'application/json',
};

async function api(method, path, body) {
  const res = await fetch(`${BASE}${path}`, { method, headers: HEADERS, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : {};
}
async function listAll(path) {
  const out = [];
  let after;
  for (let i = 0; i < 20; i++) {
    const page = await api('GET', `${path}${path.includes('?') ? '&' : '?'}first=100${after ? `&after=${after}` : ''}`);
    out.push(...(page.data ?? []));
    if (!page.page_info?.has_next_page) break;
    after = page.page_info.end_cursor;
  }
  return out;
}

const dollars = (s) => Number(String(s).replace(/[^0-9.]/g, ''));
const MONTH_DAYS = 30;

/** The fixed-price plans Whop should sell, derived from the public plan list. */
function desiredPlans() {
  const { plans } = JSON.parse(readFileSync(join(ROOT, 'dist/plans.json'), 'utf8'));
  const out = [];
  for (const p of plans.filter((x) => x.purchase === 'checkout')) {
    const days = /^every (\d+) days$/.exec(p.per);
    const period = days ? Number(days[1]) : MONTH_DAYS;
    const renewal = dollars(p.price);
    const setupMatch = /^\$([\d,]+) setup/.exec(p.setup);
    const setup = setupMatch ? dollars(setupMatch[1]) : 0;
    // Whop charges `initial_price` ON TOP OF the first `renewal_price` for recurring plans
    // (see `initial_price_due` in @whop/sdk), so initial_price is the setup fee alone.
    out.push({ name: p.name, service: p.service, period, renewal, initial: setup, visibility: 'visible', description: p.scope });
    // Repair Intro with the page-one setup fee (plan rules R8b): a hidden variant.
    if (p.name === 'Repair Intro') out.push({ name: 'Repair Intro + setup', service: p.service, period, renewal, initial: 2500, visibility: 'hidden', description: `${p.scope}. Includes the page-one setup fee.` });
  }
  return out;
}

const PRODUCT_TITLES = { repair: 'Repair', build: 'Build', protect: 'Protect' };

async function main() {
  const me = await api('GET', '/accounts/me');
  console.log(`Whop ${ENV}: ${me.title} (${me.id})`);
  const want = desiredPlans();

  // Products, one per service, matched by metadata.pmb_service.
  const products = await listAll(`/products?account_id=${me.id}`);
  try {
    const prev = JSON.parse(readFileSync(join(ROOT, 'whop', `plans.${ENV}.json`), 'utf8'));
    for (const rec of Object.values(prev.plans ?? {})) if (!products.some((p) => p.id === rec.product_id)) { try { products.push(await api('GET', `/products/${rec.product_id}`)); } catch {} }
  } catch {}
  const productId = {};
  for (const service of [...new Set(want.map((w) => w.service))]) {
    let prod = products.find((p) => p.metadata?.pmb_service === service);
    if (!prod) {
      prod = await api('POST', '/products', {
        account_id: me.id,
        title: `ProtectMyBrand ${PRODUCT_TITLES[service] ?? service}`,
        visibility: 'hidden',
        send_welcome_message: false,
        metadata: { pmb_service: service },
      });
      console.log(`  created product ${prod.title} (${prod.id})`);
    }
    productId[service] = prod.id;
  }

  // Plans, matched by metadata.pmb_plan.
  const existing = await listAll(`/plans?account_id=${me.id}`);
  // Hidden plans may not appear in the list; trust the IDs we recorded last time too.
  try {
    const prev = JSON.parse(readFileSync(join(ROOT, 'whop', `plans.${ENV}.json`), 'utf8'));
    for (const [name, rec] of Object.entries(prev.plans ?? {})) {
      if (!existing.some((p) => p.metadata?.pmb_plan === name)) {
        try { existing.push(await api('GET', `/plans/${rec.plan_id}`)); } catch {}
      }
    }
  } catch {}
  const result = {};
  for (const w of want) {
    let plan = existing.find((p) => p.metadata?.pmb_plan === w.name);
    if (plan && (Number(plan.renewal_price) !== w.renewal || Number(plan.initial_price) !== w.initial || Number(plan.billing_period) !== w.period)) {
      const was = `$${plan.initial_price} setup + $${plan.renewal_price} every ${plan.billing_period} days`;
      if (!production || process.argv.includes('--update-prices')) {
        plan = await api('PATCH', `/plans/${plan.id}`, { initial_price: w.initial, renewal_price: w.renewal, billing_period: w.period });
        console.log(`  updated plan ${w.name} (${plan.id}): was ${was}, now $${w.initial} setup + $${w.renewal} every ${w.period} days`);
      } else {
        console.warn(`  ! ${w.name} (${plan.id}) is ${was} in live Whop. Re-run with --update-prices to correct it.`);
      }
    }
    if (!plan) {
      plan = await api('POST', '/plans', {
        account_id: me.id,
        product_id: productId[w.service],
        title: w.name.slice(0, 30),
        description: w.description.slice(0, 500),
        billing_type: 'renewal',
        billing_period: w.period,
        initial_price: w.initial,
        renewal_price: w.renewal,
        currency: 'usd',
        release_method: 'buy_now',
        visibility: w.visibility,
        metadata: { pmb_plan: w.name, source: 'src/data/pricing.ts' },
      });
      console.log(`  created plan ${w.name}: $${w.initial + w.renewal} first, then $${w.renewal} every ${w.period} days (${plan.id})`);
    }
    // Guard: what Whop will charge at checkout must equal our first charge.
    const due = Number(plan.initial_price_due?.amount);
    if (Number.isFinite(due) && due !== w.initial + w.renewal) {
      throw new Error(`${w.name} (${plan.id}): Whop charges $${due} at checkout, expected $${w.initial + w.renewal}`);
    }
    result[w.name] = { plan_id: plan.id, purchase_url: plan.purchase_url, product_id: productId[w.service], setup_fee: w.initial, renewal_price: w.renewal, first_charge: w.initial + w.renewal, billing_period_days: w.period };
  }
  const outDir = join(ROOT, 'whop');
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `plans.${ENV}.json`), `${JSON.stringify({ environment: ENV, account_id: me.id, synced_at: new Date().toISOString(), plans: result }, null, 2)}\n`);
  console.log(`Wrote whop/plans.${ENV}.json (${Object.keys(result).length} plans)`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
