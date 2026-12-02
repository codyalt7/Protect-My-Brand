// Affiliate tracking (Glitchy, 2 Dec 2026).
//
// 1. A partner's link lands on our site with ?sub1=&sub2=&sub3=&sub4=
//    (affiliate id, offer id, transaction id, source). public/js/site.js keeps
//    them in the visitor's browser for ATTRIBUTION_DAYS.
// 2. The free audit request carries them to /api/lead, which saves them with
//    the visitor's email (webhook_events, source "affiliate", type "lead").
// 3. When that email buys (pmb/purchase.completed, a new purchase, not a
//    renewal), firePostback() calls Glitchy's postback URL once for that
//    payment, with the four values and the sale amount.
//
// The postback URL, with its security token, lives only in the Vercel
// environment variable GLITCHY_POSTBACK_URL, never in this public repository.
// Its placeholders {sub1} {sub2} {sub3} {sub4} and {payout_amount} are filled
// here. Without the variable nothing is sent.

const SUBS = ['sub1', 'sub2', 'sub3', 'sub4'];
export const ATTRIBUTION_DAYS = 30;
const SAFE = /^[A-Za-z0-9._~:@-]{1,100}$/;

/** The four values from a partner link, or null when there are none. Unsafe values are dropped. */
export function cleanAffiliate(input) {
  if (!input || typeof input !== 'object') return null;
  const out = {};
  for (const key of SUBS) {
    const value = typeof input[key] === 'string' ? input[key].trim() : '';
    if (value && SAFE.test(value)) out[key] = value;
  }
  if (!Object.keys(out).length) return null;
  const at = Date.parse(input.at);
  out.at = Number.isFinite(at) ? new Date(at).toISOString() : new Date().toISOString();
  return out;
}

/** Saves the partner values with the audit request (one row per request). */
export async function recordAffiliateLead(db, { email, submissionId, affiliate }) {
  const aff = cleanAffiliate(affiliate);
  if (!aff || !db?.insertOnce) return false;
  try {
    return await db.insertOnce('webhook_events', {
      id: `affiliate-lead-${String(submissionId).slice(0, 100)}`, source: 'affiliate', type: 'lead',
      payload: { email: String(email || '').toLowerCase(), submission_id: submissionId, ...aff },
    });
  } catch (e) {
    console.error('affiliate lead', e?.message);
    return false;
  }
}

/** The newest partner click for this email inside the attribution window, or null. */
export async function findAffiliate(db, email, { now = new Date(), days = ATTRIBUTION_DAYS } = {}) {
  if (!email || !db?.selectMany) return null;
  const since = new Date(now.getTime() - days * 86400000).toISOString();
  const rows = await db.selectMany('webhook_events', {
    select: 'payload,received_at', source: 'eq.affiliate', type: 'eq.lead',
    'payload->>email': `eq.${String(email).toLowerCase()}`, received_at: `gte.${since}`, order: 'received_at.desc', limit: '1',
  });
  return rows[0]?.payload ? cleanAffiliate(rows[0].payload) : null;
}

/** Glitchy's postback URL with the values filled in, or null when it is not configured. */
export function postbackUrl(template, affiliate, amountCents) {
  if (!template || !/^https:\/\//.test(template)) return null;
  const amount = Number.isFinite(Number(amountCents)) ? (Number(amountCents) / 100).toFixed(2) : '0.00';
  let url = template;
  for (const key of SUBS) url = url.split(`{${key}}`).join(encodeURIComponent(affiliate?.[key] ?? ''));
  return url.split('{payout_amount}').join(amount);
}

/**
 * Tells Glitchy about a purchase from one of its partners. Once per payment;
 * a purchase without a partner click sends nothing.
 * @returns {Promise<{ sent?: boolean, status?: number, skipped?: string }>}
 */
export async function firePostback({ db, env = process.env, fetchImpl = fetch, paymentId, email, amountCents, plan = null, now = new Date() }) {
  const template = env.GLITCHY_POSTBACK_URL;
  if (!template) return { skipped: 'not-configured' };
  if (!paymentId) return { skipped: 'no-payment-id' };
  const affiliate = await findAffiliate(db, email, { now, days: Number(env.AFFILIATE_ATTRIBUTION_DAYS) || ATTRIBUTION_DAYS });
  if (!affiliate) return { skipped: 'no-affiliate' };
  const url = postbackUrl(template, affiliate, amountCents);
  if (!url) return { skipped: 'bad-template' };
  // Claim the payment first, so a retried purchase event never pays a partner twice.
  const id = `affiliate-postback-${String(paymentId).slice(0, 150)}`;
  const claimed = await db.insertOnce('webhook_events', {
    id, source: 'affiliate', type: 'postback',
    payload: { payment_id: paymentId, plan, amount_cents: amountCents ?? null, sub1: affiliate.sub1 ?? null, sub3: affiliate.sub3 ?? null, status: 'sending' },
  });
  if (!claimed) {
    // Sent (or being sent) already: never twice. A failed try is sent again on retry.
    const held = await db.selectOne('webhook_events', { id }, 'payload');
    if (held?.payload?.status !== 'failed') return { skipped: 'already-sent' };
  }
  let status = 0;
  try {
    const res = await fetchImpl(url, { method: 'GET', signal: AbortSignal.timeout(15000) });
    status = res.status;
  } catch {
    status = 0;
  }
  const ok = status >= 200 && status < 300;
  await db.update('webhook_events', { id }, {
    payload: { payment_id: paymentId, plan, amount_cents: amountCents ?? null, sub1: affiliate.sub1 ?? null, sub3: affiliate.sub3 ?? null, status: ok ? 'sent' : 'failed', http: status },
  }).catch(() => null);
  if (!ok) throw new Error(`Glitchy postback -> ${status || 'network error'}`);
  return { sent: true, status };
}
