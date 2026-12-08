// Commas (formerly FanBasis) webhook handling: purchases, renewals, cancellations,
// failed renewals, refunds and disputes (docs/flows.md, "Commas").
//
// From the Commas API reference (commasdocs.com, read 3 Dec 2026):
// - Each request carries `x-webhook-signature`: the hex HMAC-SHA256 of the raw
//   body, keyed with the subscription's secret_key (COMMAS_WEBHOOK_SECRET).
// - Real deliveries are an envelope {id, type, created_at, data}; `id` is a UUID
//   per delivery. Amounts are in dollars.
// - The "Test Webhook" endpoint sends flat payloads (no envelope). We record them
//   and do nothing else, so a test never emails anyone.
// - Delivery is AT MOST ONCE: a failed or slow delivery is never retried. So this
//   handler always answers 200 once the signature checks out, saves the event
//   first, and raises a real-time alert if a purchase could not be processed.
//
// Payments from Commas reuse the orders and memberships tables (built for Whop):
// their IDs are stored with a "commas_" prefix in whop_payment_id and
// whop_membership_id, so they can never collide with Whop IDs.

import { createHmac, timingSafeEqual, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { sendInngestEvent } from './whop-webhook.mjs';
import { logForReport } from './flows/morning-report.mjs';
import { sendAlert } from './flows/email.mjs';

const require = createRequire(import.meta.url);
function safeRequire(p) { try { return require(p); } catch { return null; } }
// Commas product ID (e.g. "NLxj6") -> our plan name, recorded from the products API
// (`node scripts/commas-products.mjs`). Falls back to the product title.
const PRODUCTS = safeRequire('../commas/products.json')?.products ?? {};

/** Verify `x-webhook-signature` (hex HMAC-SHA256 of the raw body). */
export function verifySignature(rawBody, signature, secret) {
  if (!secret || !signature) return false;
  const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest();
  let given;
  try { given = Buffer.from(String(signature).trim().replace(/^sha256=/, ''), 'hex'); } catch { return false; }
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Our plan name for a Commas product. */
export function planFor(item, products = PRODUCTS) {
  if (!item) return null;
  const mapped = item.id != null ? products[String(item.id)] : null;
  if (mapped) return typeof mapped === 'string' ? mapped : mapped.plan;
  return item.title ? String(item.title).trim() : null;
}

const cents = (dollars) => (dollars == null || !Number.isFinite(Number(dollars)) ? null : Math.round(Number(dollars) * 100));
const emailOf = (d) => String(d?.buyer?.email || '').trim().toLowerCase() || null;
// Reserved test domains (RFC 2606/6761): never email them, never count them.
const TEST_EMAIL = /@(example\.(com|org|net)|[^@]+\.(test|example|invalid|localhost))$/i;

/**
 * Normalise one delivery: {id, type, data, test, unexpected}. Flat payloads (no envelope)
 * come from the test endpoint. A flat one that does not look like a test (a real buyer
 * email, an amount, no setup_check flag) is `unexpected`: it is saved and emailed to the
 * team right away, never quietly filed as a test. No real Commas sale had arrived by
 * 8 Dec 2026, so the live shape is unproven.
 */
export function readEvent(rawBody) {
  const body = JSON.parse(rawBody);
  const enveloped = body && typeof body.data === 'object' && body.data !== null && typeof body.type === 'string';
  const data = enveloped ? body.data : body;
  const type = String((enveloped ? body.type : body.event_type || body.type) || 'unknown');
  const id = enveloped && body.id ? String(body.id) : `flat-${createHash('sha256').update(rawBody).digest('hex').slice(0, 32)}`;
  const testEmail = TEST_EMAIL.test(emailOf(data) || '');
  const looksLikeTest = testEmail || data.setup_check === true || !(Number(data.amount) > 0) || !emailOf(data);
  const test = testEmail || (!enveloped && looksLikeTest);
  const unexpected = !enveloped && !looksLikeTest;
  return { id, type, data, test, unexpected, created_at: body.created_at ?? data.created_at ?? null };
}

// What we keep of a delivery: everything except the buyer's postal address,
// phone and custom checkout answers (not needed, so not stored).
function stored(evt) {
  const data = { ...evt.data };
  if (data.buyer) data.buyer = { id: data.buyer.id ?? null, name: data.buyer.name ?? null, email: data.buyer.email ?? null };
  delete data.customFields;
  return { id: evt.id, type: evt.type, created_at: evt.created_at, test: evt.test || undefined, unexpected: evt.unexpected || undefined, data };
}

/**
 * Handle one Commas webhook delivery.
 * @param {{ rawBody: string, headers: Record<string,string>, env?: object, db: object, send?: Function, alert?: Function }} input
 * @returns {Promise<{ status: number, body: object }>}
 */
export async function handleCommasWebhook({ rawBody, headers, env = process.env, db, send = sendInngestEvent, alert = (a) => sendAlert({ env, ...a }) }) {
  const signature = headers['x-webhook-signature'] || headers['X-Webhook-Signature'];
  if (!verifySignature(rawBody, signature, env.COMMAS_WEBHOOK_SECRET)) return { status: 401, body: { error: 'invalid signature' } };
  let evt;
  try { evt = readEvent(rawBody); } catch { return { status: 400, body: { error: 'bad json' } }; }
  const eventId = `commas-${evt.id}`;

  if (await db.selectOne('webhook_events', { id: eventId }, 'id')) return { status: 200, body: { ok: true, duplicate: true } };
  // Save first: delivery is never retried, so the event must survive any later failure.
  await db.insertOnce('webhook_events', { id: eventId, source: 'commas', type: evt.type, payload: stored(evt) });
  if (evt.test) return { status: 200, body: { ok: true, type: evt.type, test: true } };
  if (evt.unexpected) {
    const amount = Number(evt.data.amount);
    await alert({
      subject: `Commas ${evt.type} arrived in an unexpected format`,
      lines: [
        `Commas sent a ${evt.type} for $${amount.toFixed(2)} without its usual wrapper, so it was saved but not acted on.`,
        'If this is a real sale, the buyer has not had a welcome email yet. Check the payment in Commas.',
        `If it is real, finish it with: node scripts/commas-replay.mjs ${eventId}`,
      ],
      idempotencyKey: `commas-unexpected-${evt.id}`,
    }).catch(() => {});
    return { status: 200, body: { ok: true, type: evt.type, held: true } };
  }

  try {
    const out = await processEvent(evt, { env, db, send });
    return { status: 200, body: { ok: true, type: evt.type, ...out } };
  } catch (e) {
    // Answer 200 anyway (a 500 is never retried by Commas); tell the team now,
    // because a customer's purchase may be missing its welcome email.
    console.error('commas-webhook', evt.type, e?.message);
    await alert({
      subject: `Commas ${evt.type} not processed`,
      lines: [`A Commas ${evt.type} event arrived but could not be processed: ${e?.message || e}.`, `Saved as webhook_events ${eventId}. Replay it with scripts/commas-replay.mjs once fixed.`],
      idempotencyKey: `commas-failed-${evt.id}`,
    }).catch(() => {});
    return { status: 200, body: { ok: false, type: evt.type, error: 'saved, not processed' } };
  }
}

/** Act on one verified, non-test event. Exported for replays. */
export async function processEvent(evt, { env = process.env, db, send = sendInngestEvent }) {
  const d = evt.data ?? {};
  const email = emailOf(d);
  const plan = planFor(d.item);
  const sub = d.subscription ?? null;
  const subRef = sub?.id ? `commas_${sub.id}` : null;
  const paymentRef = `commas_${d.payment_id || d.transaction_history_id || evt.id}`;
  const emit = (name, payload, id) => send(name, { provider: 'commas', ...payload }, env, id);

  async function personId() {
    if (!email) return null;
    const row = await db.upsert('people', { email, ...(d.buyer?.name ? { first_name: String(d.buyer.name).trim().split(/\s+/)[0] } : {}) }, 'email');
    return row?.id ?? null;
  }
  async function auditId(person) {
    const ref = d.api_metadata?.data?.report_id;
    if (ref) return (await db.selectOne('audits', { submission_id: ref }, 'id'))?.id ?? null;
    return person ? (await db.selectOne('audits', { person_id: person }, 'id').catch(() => null))?.id ?? null : null;
  }
  async function membership(status, extra = {}) {
    if (!subRef) return null;
    return db.upsert('memberships', {
      whop_membership_id: subRef, person_id: await personId(), plan_name: plan, status,
      renews_at: sub.end_date ?? null, updated_at: new Date().toISOString(), ...extra,
    }, 'whop_membership_id');
  }
  // One morning-report line per payment, whichever event (payment.succeeded or
  // subscription.renewed) reports it first.
  const logPayment = (extra = {}) => logForReport(db, {
    id: `ops-${paymentRef}`, type: 'purchase',
    payload: { plan, amount_cents: cents(d.amount), email, provider: 'commas', payment_type: d.payment_type ?? null, ...extra },
  });

  switch (evt.type) {
    case 'payment.succeeded': {
      // Renewals are reported by subscription.renewed; only a plan's start is a purchase.
      if (Number(sub?.auto_renew_count) > 0) {
        await logPayment({ renewal: true });
        return { renewal: true };
      }
      const person = await personId();
      const order = await db.upsert('orders', {
        whop_payment_id: paymentRef, whop_membership_id: subRef, person_id: person, audit_id: await auditId(person),
        plan_name: plan, amount_cents: cents(d.amount), currency: d.currency ?? 'USD', status: 'succeeded',
      }, 'whop_payment_id');
      const setupFee = d.payment_type === 'subscription_initial_fee';
      // Purchase flow (welcome email, GA4, affiliate postback, Protect offer). One per
      // plan start: if Commas charges a setup fee as its own payment, Inngest drops the
      // second event because it has the same ID.
      await emit('pmb/purchase.completed', {
        order_id: order?.id, person_id: person, email, plan_name: plan, billing_reason: null,
        payment_id: paymentRef, report_id: d.api_metadata?.data?.report_id ?? null, logged_by_webhook: true,
      }, `commas-start-${subRef || paymentRef}`);
      await logPayment(setupFee ? { setup_fee: true } : {});
      return { order_id: order?.id, plan };
    }
    case 'subscription.created':
      await membership('active');
      return { membership: subRef };
    case 'subscription.renewed': {
      const person = await personId();
      await db.upsert('orders', {
        whop_payment_id: paymentRef, whop_membership_id: subRef, person_id: person, plan_name: plan,
        amount_cents: cents(d.amount), currency: d.currency ?? 'USD', status: 'succeeded',
      }, 'whop_payment_id');
      await membership('active');
      await logPayment({ renewal: true });
      return { renewal: true };
    }
    case 'subscription.recovered':
      await membership('active');
      return { membership: subRef };
    case 'subscription.completed':
      await membership('ended');
      return { membership: subRef };
    case 'subscription.canceled':
      await membership('canceled', { cancel_at_period_end: true });
      await logForReport(db, { id: `ops-cancel-${subRef || evt.id}`, type: 'cancellation', payload: { plan, email, until: sub?.end_date ?? null, reason: sub?.cancellation_reason ?? null, provider: 'commas' } });
      return { membership: subRef };
    case 'subscription.past_due':
      // Commas retries the card on its own schedule and each retry also sends
      // payment.failed; one report line per failed renewal is enough.
      await membership('past_due');
      await logForReport(db, { id: `ops-pastdue-${subRef || evt.id}-${sub?.first_failed_at || ''}`, type: 'payment_failed', payload: { plan, email, provider: 'commas', attempt: sub?.attempt_number ?? null, of: sub?.max_attempts ?? null } });
      return { membership: subRef };
    case 'refund.created':
      await logForReport(db, { id: `ops-refund-${d.refund_id || evt.id}`, type: 'refund', payload: { plan, amount_cents: cents(d.amount), email, provider: 'commas' } });
      return { refund: d.refund_id ?? null };
    case 'dispute.created':
    case 'dispute.updated':
      await logForReport(db, {
        id: `ops-dispute-${d.dispute_id || d.id || evt.id}-${d.status || ''}`, type: 'dispute',
        payload: { plan, amount_cents: cents(d.amount), email, provider: 'commas', status: d.status ?? null, due_by: d.due_by ?? null },
      });
      return { dispute: d.dispute_id ?? null };
    default:
      // payment.failed (checkout declines and renewal retries), payment.expired,
      // payment.canceled and product.purchased (same sale as payment.succeeded) are
      // kept in webhook_events only.
      return { ignored: true };
  }
}
