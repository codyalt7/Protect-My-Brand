// Report delivery helpers: the signed hand-off from the scanner, private report
// links, and rendering a report-kit JSON with this site's plans and Whop links.

import { createHmac, timingSafeEqual } from 'node:crypto';
import { renderReport } from '../../report-kit/render.mjs';
import { computeScore } from '../../report-kit/score.mjs';
import { recommendPlan } from '../../report-kit/recommend.mjs';
import { settings, whopPlans } from './settings.mjs';

const hmac = (secret, s) => createHmac('sha256', secret).update(s).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

// ---------- Signed hand-off (scanner -> POST /api/scan-complete) ----------
// Headers: x-pmb-timestamp (unix seconds) and x-pmb-signature = "sha256=" + HMAC(secret, `${timestamp}.${rawBody}`).

export function signHandoff(rawBody, secret, ts = Math.floor(Date.now() / 1000)) {
  return { 'x-pmb-timestamp': String(ts), 'x-pmb-signature': `sha256=${hmac(secret, `${ts}.${rawBody}`)}` };
}

export function verifyHandoff(rawBody, headers, secret, nowMs = Date.now()) {
  if (!secret) return false;
  const ts = Number(headers['x-pmb-timestamp']);
  if (!Number.isFinite(ts) || Math.abs(nowMs / 1000 - ts) > 300) return false;
  return same(`sha256=${hmac(secret, `${ts}.${rawBody}`)}`, headers['x-pmb-signature'] ?? '');
}

// ---------- Private report links (/api/report?t=...) ----------

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const reportToken = (auditId, secret) => `${auditId}.${hmac(secret, `report:${auditId}`).slice(0, 32)}`;
export function readReportToken(token, secret) {
  if (!secret || typeof token !== 'string') return null;
  const [id, sig] = token.split('.', 2);
  return UUID.test(id ?? '') && same(hmac(secret, `report:${id}`).slice(0, 32), sig ?? '') ? id : null;
}
export const linkSecret = (env) => env.REPORT_LINK_SECRET || env.UNSUBSCRIBE_SECRET;

// ---------- Rendering ----------

/** The live plan list, with this environment's Whop checkout links filled in. */
export async function plansWithCheckout(s, fetchImpl = fetch) {
  const res = await fetchImpl(s.plansUrl);
  if (!res.ok) throw new Error(`plans.json -> ${res.status}`);
  const { plans } = await res.json();
  if (s.paymentProvider !== 'whop') return plans; // Commas: links are already in the plan list
  const w = whopPlans(s.whopEnv);
  return plans.map((p) => ({
    ...p,
    checkout_url: w[p.name]?.purchase_url ?? p.checkout_url ?? null,
    ...(p.name === 'Repair Intro' && w['Repair Intro + setup'] ? { checkout_url_with_setup: w['Repair Intro + setup'].purchase_url } : {}),
  }));
}

/** Validate and render. Throws with the report kit's error list when the report is not valid. */
export async function prepareReport(report, { env = process.env, fetchImpl = fetch, reportUrl = '', plans = null } = {}) {
  const s = settings(env);
  const list = plans ?? await plansWithCheckout(s, fetchImpl);
  const links = s.paymentProvider === 'whop'
    ? Object.values(whopPlans(s.whopEnv)).map((r) => r.purchase_url)
    : list.flatMap((p) => [p.checkout_url, p.checkout_url_with_setup, p.bundle_checkout_url]).filter(Boolean);
  const hosts = [...new Set(links.map((u) => new URL(u).hostname))];
  const config = {
    site: s.site, logo_png: s.logo, pricing_url: s.pricingUrl, booking_url: s.bookingUrl,
    physical_address: s.physicalAddress, checkout_hosts: hosts,
  };
  const out = await renderReport(report, { plans: list, config, reportUrl });
  const score = computeScore(report);
  const rec = recommendPlan(report);
  return { ...out, plans: list, score, recommendation: rec };
}
