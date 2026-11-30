// Offline checks for the Whop webhook handler: signatures, dedupe, saves, retries.
// Run: npm run test:flows
import { Webhook } from 'standardwebhooks';
import { handleWhopWebhook, planNameFor } from '../lib/whop-webhook.mjs';

const SECRET = 'ws_test_secret_for_unit_tests_only';
// Whop signs with the literal bytes of its ws_ secret (see @whop/sdk verifyWebhook).
const signer = new Webhook(Buffer.from(SECRET, 'utf8').toString('base64'));
let n = 0;
function delivery(type, data) {
  const id = `msg_${++n}_${Date.now()}`;
  const body = JSON.stringify({ id: `evt_${n}`, type, timestamp: new Date().toISOString(), data });
  const ts = new Date();
  return { rawBody: body, headers: { 'webhook-id': id, 'webhook-timestamp': String(Math.floor(ts / 1000)), 'webhook-signature': signer.sign(id, ts, body) } };
}

function fakeDb({ failOn } = {}) {
  const t = { webhook_events: [], people: [], orders: [], memberships: [], audits: [{ id: 'aud_1', submission_id: 'SAMPLE-B-2207' }] };
  const by = (table, match) => t[table].find((r) => Object.entries(match).every(([k, v]) => r[k] === v));
  return {
    t,
    async insertOnce(table, row) { if (by(table, { id: row.id })) return false; t[table].push(row); return true; },
    async upsert(table, row, key) {
      if (failOn === table) throw new Error(`simulated ${table} failure`);
      const hit = by(table, { [key]: row[key] });
      if (hit) { Object.assign(hit, row); return hit; }
      const rec = { id: `${table}_${t[table].length + 1}`, ...row }; t[table].push(rec); return rec;
    },
    async update(table, match, patch) { const hit = by(table, match); if (hit) Object.assign(hit, patch); return hit ? [hit] : []; },
    async selectOne(table, match) { return by(table, match) ?? null; },
  };
}

const env = { WHOP_SANDBOX_WEBHOOK_SECRET: SECRET, WHOP_ENVIRONMENT: 'sandbox' };
let failed = 0;
const check = async (name, fn) => { try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); } };
const assert = (c, m) => { if (!c) throw new Error(m); };

await check('rejects a delivery that is not signed by Whop', async () => {
  const db = fakeDb(); const d = delivery('payment.succeeded', { id: 'pay_x' });
  const r = await handleWhopWebhook({ ...d, headers: { ...d.headers, 'webhook-signature': 'v1,AAAA' }, env, db, send: async () => {} });
  assert(r.status === 401 && db.t.orders.length === 0, JSON.stringify(r));
});

await check('payment.succeeded saves the customer and order, ties it to the audit, and hands it to the flows once', async () => {
  const db = fakeDb(); const sent = [];
  const core = planNameFor('plan_3Gf1ltmZsYWKe', 'sandbox');
  assert(core === 'Repair Core', `plan map: ${core}`);
  const d = delivery('payment.succeeded', { id: 'pay_1', customer_email: 'Buyer@Example.com', variant_id: 'plan_3Gf1ltmZsYWKe', membership_id: 'mem_1', total: 2500, currency: 'usd', billing_reason: 'subscription_create', metadata: { report_id: 'SAMPLE-B-2207' } });
  const r = await handleWhopWebhook({ ...d, env, db, send: async (name, data, _env, id) => sent.push({ name, data, id }) });
  assert(r.status === 200, JSON.stringify(r));
  assert(db.t.people[0]?.email === 'buyer@example.com', 'email not normalised');
  const o = db.t.orders[0];
  assert(o.plan_name === 'Repair Core' && o.amount_cents === 250000 && o.status === 'succeeded' && o.audit_id === 'aud_1', JSON.stringify(o));
  assert(sent.length === 1 && sent[0].name === 'pmb/purchase.completed' && sent[0].id === `whop-${d.headers['webhook-id']}`, JSON.stringify(sent));
  assert(db.t.webhook_events.length === 1, 'delivery not recorded');
  const again = await handleWhopWebhook({ ...d, env, db, send: async () => sent.push('dup') });
  assert(again.body.duplicate && sent.length === 1 && db.t.orders.length === 1, 'duplicate delivery was processed');
});

await check('a failure part-way leaves the delivery unrecorded, so Whop retries and the retry completes', async () => {
  const db = fakeDb({ failOn: 'orders' });
  const d = delivery('payment.succeeded', { id: 'pay_2', customer_email: 'retry@example.com', variant_id: 'plan_3Gf1ltmZsYWKe', total: 2500, currency: 'usd' });
  let threw = false;
  try { await handleWhopWebhook({ ...d, env, db, send: async () => {} }); } catch { threw = true; }
  assert(threw && db.t.webhook_events.length === 0, 'failed delivery was recorded');
  // Whop retries the same delivery once the database is healthy again.
  const healthy = fakeDb(); healthy.t.people = db.t.people;
  const r = await handleWhopWebhook({ ...d, env, db: healthy, send: async () => {} });
  assert(r.status === 200 && healthy.t.orders.length === 1 && healthy.t.webhook_events.length === 1, 'retry did not complete');
});

await check('payment.failed, refund and dispute update the order status', async () => {
  const db = fakeDb(); const sent = [];
  const s = async (name) => sent.push(name);
  await handleWhopWebhook({ ...delivery('payment.failed', { id: 'pay_3', customer_email: 'late@example.com', variant_id: 'plan_vHH8ZzfbPaIlY', total: 497, currency: 'usd' }), env, db, send: s });
  assert(db.t.orders[0].status === 'failed' && db.t.orders[0].plan_name === 'Protect Managed', JSON.stringify(db.t.orders[0]));
  await handleWhopWebhook({ ...delivery('refund.created', { id: 're_1', payment_id: 'pay_3' }), env, db, send: s });
  assert(db.t.orders[0].status === 'refunded', 'refund not applied');
  await handleWhopWebhook({ ...delivery('dispute.created', { id: 'dp_1', payment_id: 'pay_3' }), env, db, send: s });
  assert(db.t.orders[0].status === 'disputed', 'dispute not applied');
  assert(sent.join(',') === 'pmb/payment.failed,pmb/payment.refunded,pmb/payment.disputed', sent.join(','));
});

await check('membership.updated with a scheduled cancellation saves it and starts the retention flow', async () => {
  const db = fakeDb(); const sent = [];
  await handleWhopWebhook({ ...delivery('membership.updated', { id: 'mem_9', status: 'active', cancel_at_period_end: true, current_period_end: '2026-12-29T00:00:00Z', variant_id: 'plan_aR3sdkxyfP42i' }), env, db, send: async (name) => sent.push(name) });
  const m = db.t.memberships[0];
  assert(m.cancel_at_period_end && m.plan_name === 'Repair Intro' && m.renews_at === '2026-12-29T00:00:00Z', JSON.stringify(m));
  assert(sent[0] === 'pmb/membership.canceling', sent.join(','));
});

await check('live and sandbox webhooks share the endpoint; the verifying secret picks the environment', async () => {
  const LIVE = 'ws_live_secret_for_unit_tests_only';
  const liveSigner = new Webhook(Buffer.from(LIVE, 'utf8').toString('base64'));
  const id = `msg_live_${Date.now()}`; const ts = new Date();
  const body = JSON.stringify({ id: 'evt_live', type: 'payment.succeeded', timestamp: ts.toISOString(), data: { id: 'pay_live', customer_email: 'a@pmb-test.io', variant_id: 'plan_unknown', total: 1, currency: 'usd' } });
  const headers = { 'webhook-id': id, 'webhook-timestamp': String(Math.floor(ts / 1000)), 'webhook-signature': liveSigner.sign(id, ts, body) };
  const both = { WHOP_WEBHOOK_SECRET: LIVE, WHOP_SANDBOX_WEBHOOK_SECRET: SECRET };
  const sent = [];
  const live = await handleWhopWebhook({ rawBody: body, headers, env: both, db: fakeDb(), send: async (n, d) => sent.push(d) });
  assert(live.status === 200 && live.body.whop_env === 'production' && sent[0].whop_env === 'production', JSON.stringify(live));
  const sb = delivery('payment.succeeded', { id: 'pay_sb', customer_email: 'b@pmb-test.io', variant_id: 'plan_3Gf1ltmZsYWKe', total: 1, currency: 'usd' });
  const r = await handleWhopWebhook({ ...sb, env: both, db: fakeDb(), send: async () => {} });
  assert(r.status === 200 && r.body.whop_env === 'sandbox', JSON.stringify(r));
  const none = await handleWhopWebhook({ ...sb, env: { WHOP_WEBHOOK_SECRET: LIVE }, db: fakeDb(), send: async () => {} });
  assert(none.status === 401, 'sandbox delivery accepted with only the live secret');
});

await check('unknown event types are acknowledged and ignored', async () => {
  const db = fakeDb();
  const r = await handleWhopWebhook({ ...delivery('invoice.created', { id: 'inv_1' }), env, db, send: async () => {} });
  assert(r.status === 200 && r.body.ignored, JSON.stringify(r));
});

console.log(failed ? `\n${failed} flow check(s) failed` : '\nAll flow checks passed');
process.exit(failed ? 1 : 0);
