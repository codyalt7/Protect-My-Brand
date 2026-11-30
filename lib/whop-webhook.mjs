// Whop webhook handling (docs/flows.md, flow 1 "Purchase").
// 1. Verify the Standard Webhooks signature with Whop's own helper.
// 2. Skip deliveries already processed (webhook_events).
// 3. Save the customer, order and membership in Supabase. Every write is an upsert
//    on Whop's own IDs, so reprocessing a retried delivery is safe.
// 4. Hand the event to the flows (Inngest) with the delivery ID as the event ID,
//    so Inngest drops a duplicate.
// 5. Record the delivery last: a failure before this point makes Whop retry.

import { createRequire } from 'node:module';
import { unwrapWebhook } from '@whop/sdk/helpers';

const require = createRequire(import.meta.url);
const PLAN_MAPS = {
  sandbox: safeRequire('../whop/plans.sandbox.json'),
  production: safeRequire('../whop/plans.production.json'),
};
function safeRequire(p) { try { return require(p); } catch { return null; } }

/** Plan name for a Whop plan (variant) ID, from the IDs recorded by `npm run whop:sync`. */
export function planNameFor(variantId, env = 'sandbox', metadata = null) {
  if (metadata?.plan) return String(metadata.plan);
  if (metadata?.pmb_plan) return String(metadata.pmb_plan);
  const map = PLAN_MAPS[env]?.plans ?? {};
  for (const [name, rec] of Object.entries(map)) if (rec.plan_id === variantId) return name;
  return null;
}

const cents = (v) => {
  if (v == null) return null;
  const n = typeof v === 'object' ? Number(v.amount ?? v.value ?? NaN) : Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) : null;
};
const email = (d) => (d.customer_email || d.user?.email || d.member?.email || '').trim().toLowerCase() || null;

/** Send an event to Inngest (no-op without a key, so local runs and tests stay offline). */
export async function sendInngestEvent(name, data, env = process.env, id = undefined) {
  if (!env.INNGEST_EVENT_KEY) return { skipped: true };
  const res = await fetch(`https://inn.gs/e/${env.INNGEST_EVENT_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, data, ...(id ? { id } : {}) }),
  });
  if (!res.ok) throw new Error(`Inngest event ${name} -> ${res.status}`);
  return { sent: true };
}

/**
 * Handle one Whop webhook delivery.
 * @param {{ rawBody: string, headers: Record<string,string>, env?: object, db: object, send?: Function }} input
 * @returns {Promise<{ status: number, body: object }>}
 */
export async function handleWhopWebhook({ rawBody, headers, env = process.env, db, send = sendInngestEvent }) {
  // One endpoint serves both Whop environments: the live webhook signs with
  // WHOP_WEBHOOK_SECRET, the sandbox one with WHOP_SANDBOX_WEBHOOK_SECRET. The
  // secret that verifies tells us which plan list the payment belongs to.
  let event;
  let whopEnv;
  for (const [envName, key] of [['production', env.WHOP_WEBHOOK_SECRET], ['sandbox', env.WHOP_SANDBOX_WEBHOOK_SECRET]]) {
    if (!key) continue;
    try { event = unwrapWebhook(rawBody, { headers, key }); whopEnv = envName; break; } catch { /* try the next secret */ }
  }
  if (!event) return { status: 401, body: { error: 'invalid signature' } };
  const deliveryId = headers['webhook-id'] || headers['Webhook-Id'] || event.id;
  const type = event.type;
  const data = event.data ?? {};

  if (await db.selectOne('webhook_events', { id: String(deliveryId) }, 'id')) return { status: 200, body: { ok: true, duplicate: true } };
  const emit = (name, payload) => send(name, payload, env, `whop-${deliveryId}`);

  const meta = data.metadata ?? null;
  const out = { ok: true, type, whop_env: whopEnv };

  async function person(addr) {
    if (!addr) return null;
    const row = await db.upsert('people', { email: addr }, 'email');
    return row?.id ?? null;
  }
  async function auditId() {
    const ref = meta?.report_id;
    if (!ref) return null;
    const row = await db.selectOne('audits', { submission_id: ref }, 'id');
    return row?.id ?? null;
  }

  switch (type) {
    case 'payment.succeeded':
    case 'payment.failed': {
      const personId = await person(email(data));
      const order = await db.upsert('orders', {
        whop_payment_id: data.id,
        whop_membership_id: data.membership_id ?? null,
        person_id: personId,
        audit_id: await auditId(),
        plan_name: planNameFor(data.variant_id, whopEnv, meta),
        amount_cents: cents(data.total ?? data.usd_total ?? data.subtotal),
        currency: data.currency ?? null,
        status: type === 'payment.succeeded' ? 'succeeded' : 'failed',
      }, 'whop_payment_id');
      out.order_id = order?.id;
      await emit(type === 'payment.succeeded' ? 'pmb/purchase.completed' : 'pmb/payment.failed', {
        order_id: order?.id, person_id: personId, email: email(data), plan_name: order?.plan_name,
        billing_reason: data.billing_reason ?? null, whop_payment_id: data.id, whop_membership_id: data.membership_id ?? null,
        report_id: meta?.report_id ?? null, recovery_url: data.recovery_url ?? null, whop_env: whopEnv,
      });
      break;
    }
    case 'refund.created':
    case 'dispute.created': {
      const paymentId = data.payment_id ?? data.payment?.id;
      if (paymentId) await db.update('orders', { whop_payment_id: paymentId }, { status: type === 'refund.created' ? 'refunded' : 'disputed' });
      await emit(type === 'refund.created' ? 'pmb/payment.refunded' : 'pmb/payment.disputed', { whop_payment_id: paymentId ?? null });
      break;
    }
    case 'membership.activated':
    case 'membership.updated': {
      const personId = await person(email(data));
      const row = await db.upsert('memberships', {
        whop_membership_id: data.id,
        person_id: personId,
        plan_name: planNameFor(data.variant_id, whopEnv, meta),
        status: String(data.status ?? 'unknown'),
        cancel_at_period_end: !!data.cancel_at_period_end,
        renews_at: data.current_period_end ?? null,
        updated_at: new Date().toISOString(),
      }, 'whop_membership_id');
      out.membership_id = row?.id;
      if (type === 'membership.updated' && data.cancel_at_period_end) await emit('pmb/membership.canceling', { whop_membership_id: data.id, person_id: personId });
      break;
    }
    default:
      out.ignored = true;
  }
  await db.insertOnce('webhook_events', { id: String(deliveryId), source: 'whop', type: String(type), payload: event });
  return { status: 200, body: out };
}
