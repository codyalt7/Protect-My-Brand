// Price test bookkeeping (lib/experiments.mjs): visits, audit requests and
// purchases per version, kept in webhook_events (source "experiment"), and the
// running result for the morning report.

import { randomUUID } from 'node:crypto';
import { PRICE_TEST, VARIANTS, cleanPriceTest } from '../experiments.mjs';

const SITE_ORIGINS = /^https:\/\/(www\.)?protectmybrand\.com$|^https:\/\/protect-my-brand-v2[a-z0-9-]*\.vercel\.app$/;

/** One visit from a price test page. Only from our own pages; stores test, version and path. */
export async function handleExperimentView({ body, headers = {}, db }) {
  const origin = String(headers.origin || '');
  if (!SITE_ORIGINS.test(origin)) return { status: 403, body: { error: 'origin' } };
  if (!PRICE_TEST.active) return { status: 200, body: { ok: true, counted: false } };
  const test = cleanPriceTest(body);
  const page = typeof body?.page === 'string' && /^\/lp\/page-one(\/[a-z-]{1,30})?\/?$/.test(body.page) ? body.page.replace(/\/$/, '') : null;
  if (!test || !page) return { status: 400, body: { error: 'invalid' } };
  await db.insertOnce('webhook_events', { id: `exp-view-${randomUUID()}`, source: 'experiment', type: 'view', payload: { ...test, page } });
  return { status: 202, body: { ok: true } };
}

/** The version a visitor saw, saved with their audit request (one row per request). */
export async function recordExperimentLead(db, { email, submissionId, priceTest }) {
  const test = cleanPriceTest(priceTest);
  if (!test || !PRICE_TEST.active || !db?.insertOnce) return false;
  try {
    return await db.insertOnce('webhook_events', {
      id: `exp-lead-${String(submissionId).slice(0, 100)}`, source: 'experiment', type: 'lead',
      payload: { ...test, email: String(email || '').toLowerCase(), submission_id: submissionId },
    });
  } catch (e) {
    console.error('experiment lead', e?.message);
    return false;
  }
}

/** Two-proportion z score; 0 when either side is empty. */
export function zScore(a, n1, b, n2) {
  if (!n1 || !n2) return 0;
  const p = (a + b) / (n1 + n2);
  const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
  return se ? (b / n2 - a / n1) / se : 0;
}

const pct = (x, n) => (n ? `${(100 * x / n).toFixed(1)}%` : '0%');

/**
 * Running result since the test started: visits, audit requests and purchases
 * per version, and whether the difference in audit requests is likely real.
 * Returns report lines, or [] when no test is running.
 */
export async function priceTestLines(db) {
  if (!PRICE_TEST.active) return [];
  const since = `${PRICE_TEST.start}T00:00:00Z`;
  const count = async (query) => (typeof db.count === 'function'
    ? db.count('webhook_events', query)
    : (await db.selectMany('webhook_events', query)).length);
  const rows = {};
  for (const variant of VARIANTS) {
    const base = { source: 'eq.experiment', 'payload->>test': `eq.${PRICE_TEST.id}`, 'payload->>variant': `eq.${variant}`, received_at: `gte.${since}` };
    rows[variant] = { views: await count({ ...base, type: 'eq.view' }), leads: await db.selectMany('webhook_events', { select: 'payload', ...base, type: 'eq.lead', limit: '5000' }) };
  }
  const purchases = await db.selectMany('webhook_events', { select: 'payload', source: 'eq.ops', type: 'eq.purchase', received_at: `gte.${since}`, limit: '5000' });
  const bought = (leads) => {
    const emails = new Set(leads.map((l) => l.payload?.email).filter(Boolean));
    return purchases.filter((p) => !p.payload?.renewal && emails.has(String(p.payload?.email || '').toLowerCase()));
  };
  const buyers = (list) => new Set(list.map((p) => String(p.payload?.email || '').toLowerCase())).size;
  const s = rows.shown; const h = rows.hidden;
  const sBuy = bought(s.leads); const hBuy = bought(h.leads);
  const money = (list) => `$${list.reduce((sum, p) => sum + (Number(p.payload?.amount_cents) || 0), 0) / 100}`;
  const lines = [`Running since ${PRICE_TEST.start}, ad landing pages only, visitors split 50/50.`,
    `Price shown: ${s.views} visits, ${s.leads.length} audits (${pct(s.leads.length, s.views)}), ${buyers(sBuy)} purchases (${money(sBuy)})`,
    `Price hidden: ${h.views} visits, ${h.leads.length} audits (${pct(h.leads.length, h.views)}), ${buyers(hBuy)} purchases (${money(hBuy)})`];
  const z = zScore(s.leads.length, s.views, h.leads.length, h.views);
  if (s.views < 200 || h.views < 200 || s.leads.length + h.leads.length < 40) lines.push('Too early to call: wait for at least 200 visits and 40 audits in total.');
  else if (Math.abs(z) >= 1.96) lines.push(`${z > 0 ? 'Hiding' : 'Showing'} the price gets more audit requests, and the difference is likely real (95% confidence). Check purchases before deciding.`);
  else lines.push('No clear difference in audit requests yet.');
  return lines;
}
