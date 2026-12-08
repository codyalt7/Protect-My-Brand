// Purchase cross-check: every hour, compare recent Commas payments with our orders.
//
// Commas delivers each webhook at most once: "a webhook your server drops is gone.
// Reconcile against the API instead" (commasdocs.com, read 8 Dec 2026). A sale whose
// webhook never arrived, or arrived in a shape we could not act on, has no order, so
// its buyer gets no welcome email. This finds those sales and emails the team once
// per payment, in real time (a real customer is affected).
//
// Env: COMMAS_API_KEY (any key with the checkout-sessions read scope). Without it the
// check does nothing. Alerts carry the Commas transaction ID, amount, product and
// time, never the buyer's name or email.

const BASE = 'https://www.fanbasis.com/public-api';
const HOUR_MS = 60 * 60 * 1000;
export const LOOKBACK_MS = 72 * HOUR_MS;
// Give the webhook and its processing time to land before calling a sale missing.
export const GRACE_MS = 20 * 60 * 1000;
// An order counts for a payment when it is for the same buyer within this window.
export const MATCH_WINDOW_MS = 36 * HOUR_MS;
const MAX_PAGES = 5;
const TEST_EMAIL = /@(example\.(com|org|net)|[^@]+\.(test|example|invalid|localhost))$/i;

const lower = (s) => String(s || '').trim().toLowerCase();
const when = (s) => Date.parse(String(s || '').replace(' ', 'T'));

/** Recent Commas payments (newest pages first), stopping once a page is entirely older than the lookback. */
export async function recentPayments({ key, fetchImpl = fetch, now = Date.now() }) {
  const out = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const res = await fetchImpl(`${BASE}/checkout-sessions/transactions?page=${page}&per_page=100`, { headers: { 'x-api-key': key, Accept: 'application/json' } });
    if (!res.ok) throw new Error(`Commas transactions -> ${res.status}`);
    const body = await res.json();
    const rows = body?.data?.transactions ?? [];
    out.push(...rows);
    const allOld = rows.length && rows.every((t) => now - when(t.transaction_date) > LOOKBACK_MS);
    if (!body?.data?.pagination?.has_more || allOld) break;
  }
  return out;
}

/** Payments in the window that have no order for the same buyer near the same time. */
export function missingOrders(payments, orders, { now = Date.now() } = {}) {
  const byEmail = new Map();
  for (const o of orders) {
    const email = lower(o.people?.email ?? o.email);
    if (!email) continue;
    if (!byEmail.has(email)) byEmail.set(email, []);
    byEmail.get(email).push(when(o.created_at));
  }
  return payments.filter((t) => {
    const at = when(t.transaction_date);
    const email = lower(t.fan?.email);
    if (!Number.isFinite(at) || now - at > LOOKBACK_MS || now - at < GRACE_MS) return false;
    if (!email || TEST_EMAIL.test(email) || !(Number(t.amount) > 0)) return false;
    return !(byEmail.get(email) || []).some((o) => Math.abs(o - at) <= MATCH_WINDOW_MS);
  });
}

/** The hourly job. Returns what it found; emails the team once per missing payment. */
export async function reconcileCommas({ env = process.env, db, fetchImpl = fetch, alert, now = Date.now() }) {
  if (!env.COMMAS_API_KEY) return { skipped: 'no COMMAS_API_KEY' };
  const payments = await recentPayments({ key: env.COMMAS_API_KEY, fetchImpl, now });
  const since = new Date(now - LOOKBACK_MS - MATCH_WINDOW_MS).toISOString();
  const orders = await db.selectMany('orders', { select: 'created_at,people(email)', whop_payment_id: 'like.commas_*', created_at: `gte.${since}`, limit: '1000' });
  const missing = missingOrders(payments, orders, { now });
  let alerted = 0;
  for (const t of missing) {
    // One email per payment, however many hourly runs see it. Recorded after the email
    // goes out, so a failed email is tried again next hour.
    const marker = `ops-commas-missing-${t.id}`;
    if (await db.selectOne('webhook_events', { id: marker }, 'id')) continue;
    await alert({
      subject: 'A Commas sale has no order on the site',
      lines: [
        `Commas payment ${t.id}: $${Number(t.amount).toFixed(2)} for ${t.product?.title ?? t.service?.title ?? 'an unknown product'} at ${t.transaction_date}.`,
        'There is no matching order, so the buyer probably has not had a welcome email or kickoff.',
        'Look the payment up in Commas (Transactions). If webhook_events has the Commas event, finish it with node scripts/commas-replay.mjs <id>; if not, the webhook never arrived: contact the buyer by hand.',
      ],
      idempotencyKey: `commas-missing-${t.id}`,
    });
    await db.insertOnce('webhook_events', {
      id: marker, source: 'ops', type: 'commas_missing_order',
      payload: { transaction_id: t.id, amount: Number(t.amount), product: t.product?.title ?? t.service?.title ?? null, at: t.transaction_date },
    });
    alerted += 1;
  }
  return { payments: payments.length, missing: missing.length, alerted };
}
