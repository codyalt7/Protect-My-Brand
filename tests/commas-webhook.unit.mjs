// Commas webhook: signature, test events, purchase vs renewal vs setup fee,
// cancellations, failed renewals, refunds, disputes, and "saved even if processing fails".
// Payload shapes follow the Commas API reference (commasdocs.com, 3 Dec 2026).
// Run: node tests/commas-webhook.unit.mjs

import { createHmac } from 'node:crypto';
import { handleCommasWebhook, verifySignature, readEvent, planFor } from '../lib/commas-webhook.mjs';

let failed = 0;
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
async function check(name, fn) {
  try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}

const SECRET = 'whsk_test_secret';
const ENV = { COMMAS_WEBHOOK_SECRET: SECRET };
const sign = (raw, secret = SECRET) => createHmac('sha256', secret).update(raw).digest('hex');

function fakeDb() {
  const t = { webhook_events: [], people: [], orders: [], memberships: [], audits: [] };
  let n = 0;
  const key = { people: 'email', orders: 'whop_payment_id', memberships: 'whop_membership_id' };
  return {
    t,
    async selectOne(table, match) { return t[table].find((r) => Object.entries(match).every(([k, v]) => String(r[k]) === String(v))) ?? null; },
    async insertOnce(table, row) { if (t[table].some((r) => r.id === row.id)) return false; t[table].push({ received_at: new Date().toISOString(), ...row }); return true; },
    async upsert(table, row) {
      const k = key[table]; const i = t[table].findIndex((r) => r[k] === row[k]);
      if (i >= 0) { t[table][i] = { ...t[table][i], ...row }; return t[table][i]; }
      const rec = { id: `${table}-${++n}`, ...row }; t[table].push(rec); return rec;
    },
  };
}
function harness() {
  const db = fakeDb(); const sent = []; const alerts = [];
  const send = async (name, data, env, id) => { sent.push({ name, data, id }); return { sent: true }; };
  const alert = async (a) => { alerts.push(a); };
  const deliver = (body, opts = {}) => {
    const raw = typeof body === 'string' ? body : JSON.stringify(body);
    return handleCommasWebhook({ rawBody: raw, headers: { 'x-webhook-signature': opts.sig ?? sign(raw) }, env: ENV, db: opts.db ?? db, send, alert });
  };
  return { db, sent, alerts, deliver };
}

const buyer = { id: 'user_4Kd9mQ2xZ7Lp', name: 'Dana Lee', email: 'Dana@Harbor-Roofing.co', phone: '+13055550100', address: { line1: '1 Main St' } };
const envelope = (type, data, id) => ({ id: id || `evt-${type}-${Math.random().toString(36).slice(2)}`, type, created_at: '2026-12-03T21:00:00+00:00', data: { event_type: type, ...data } });
const firstPayment = (extra = {}) => envelope('payment.succeeded', {
  payment_id: 'ORD-AAAA-BBBB-CCCC', amount: 497, currency: 'USD', status: 'succeeded', payment_type: 'subscription', buyer,
  item: { id: 'NLxj6', title: 'Repair Intro', type: 'subscription' },
  subscription: { id: 'qYyEp', status: 'active', start_date: '2026-12-03T21:00:00+00:00', end_date: '2027-01-03T21:00:00+00:00', payment_frequency: 'monthly', auto_renew_count: 0 },
  api_metadata: { data: null }, customFields: [{ label: 'x', type: 'text', value: 'y' }], ...extra,
}, extra.__id);

await check('signature: hex HMAC-SHA256 of the raw body; wrong, missing or other-secret signatures get 401 and nothing is saved', async () => {
  const raw = JSON.stringify(firstPayment());
  assert(verifySignature(raw, sign(raw), SECRET) && !verifySignature(raw, sign(raw, 'other'), SECRET) && !verifySignature(raw, '', SECRET) && !verifySignature(raw, 'zz', SECRET), 'verify');
  assert(!verifySignature(raw, sign(raw), undefined), 'no secret configured must fail');
  const h = harness();
  const r = await h.deliver(raw, { sig: sign(raw, 'other') });
  assert(r.status === 401 && h.db.t.webhook_events.length === 0 && h.sent.length === 0, JSON.stringify(r));
});

await check('first payment: saved, person + order recorded, one purchase event (keyed on the subscription), one morning-report line; address and custom fields not stored', async () => {
  const h = harness();
  const r = await h.deliver(firstPayment());
  assert(r.status === 200 && r.body.ok && r.body.plan === 'Repair Intro', JSON.stringify(r));
  const order = h.db.t.orders[0];
  assert(order.whop_payment_id === 'commas_ORD-AAAA-BBBB-CCCC' && order.whop_membership_id === 'commas_qYyEp' && order.amount_cents === 49700 && order.status === 'succeeded', JSON.stringify(order));
  assert(h.db.t.people[0].email === 'dana@harbor-roofing.co' && h.db.t.people[0].first_name === 'Dana', JSON.stringify(h.db.t.people));
  assert(h.sent.length === 1 && h.sent[0].name === 'pmb/purchase.completed' && h.sent[0].id === 'commas-start-commas_qYyEp' && h.sent[0].data.provider === 'commas' && h.sent[0].data.logged_by_webhook === true && h.sent[0].data.payment_id === 'commas_ORD-AAAA-BBBB-CCCC', JSON.stringify(h.sent));
  const log = h.db.t.webhook_events.filter((e) => e.source === 'ops');
  assert(log.length === 1 && log[0].type === 'purchase' && log[0].payload.amount_cents === 49700 && log[0].payload.plan === 'Repair Intro' && !log[0].payload.renewal, JSON.stringify(log));
  const saved = h.db.t.webhook_events.find((e) => e.source === 'commas');
  assert(saved && !saved.payload.data.buyer.address && !saved.payload.data.buyer.phone && !saved.payload.data.customFields, JSON.stringify(saved));
});

await check('the same delivery twice is processed once', async () => {
  const h = harness(); const evt = firstPayment({ __id: 'dup-1' });
  await h.deliver(evt); const again = await h.deliver(evt);
  assert(again.body.duplicate === true && h.sent.length === 1 && h.db.t.orders.length === 1, JSON.stringify(again));
});

await check('setup fee charged as its own payment: recorded and reported as a setup fee; the purchase event has the same ID, so the welcome email goes once', async () => {
  const h = harness();
  await h.deliver(firstPayment());
  await h.deliver(firstPayment({ payment_id: 'ORD-FEE1-FEE2-FEE3', amount: 1000, payment_type: 'subscription_initial_fee' }));
  assert(h.db.t.orders.length === 2 && h.sent.length === 2 && h.sent[0].id === h.sent[1].id, JSON.stringify(h.sent.map((s) => s.id)));
  const fee = h.db.t.webhook_events.find((e) => e.id === 'ops-commas_ORD-FEE1-FEE2-FEE3');
  assert(fee && fee.payload.setup_fee === true && fee.payload.amount_cents === 100000, JSON.stringify(fee));
});

await check('renewal: subscription.renewed logs one renewal line; a payment.succeeded for the same renewal adds nothing and starts no welcome flow', async () => {
  const h = harness();
  const renewalData = { payment_id: 'ORD-REN1-REN2-REN3', amount: 497, currency: 'USD', buyer, item: { id: 'NLxj6', title: 'Repair Intro', type: 'subscription' }, subscription: { id: 'qYyEp', status: 'active', auto_renew_count: 1, renewed_at: '2027-01-03T21:00:00+00:00' } };
  await h.deliver(envelope('subscription.renewed', renewalData));
  await h.deliver(envelope('payment.succeeded', { ...renewalData, payment_type: 'subscription', status: 'succeeded' }));
  const lines = h.db.t.webhook_events.filter((e) => e.source === 'ops');
  assert(lines.length === 1 && lines[0].payload.renewal === true && h.sent.length === 0, JSON.stringify({ lines, sent: h.sent }));
  assert(h.db.t.memberships[0]?.status === 'active', 'membership kept active');
});

await check('test events (flat payloads, or reserved test emails) are saved and nothing else happens', async () => {
  const h = harness();
  const flat = { event_type: 'payment.succeeded', payment_id: 'ORD-TEST', amount: 29.99, buyer: { email: 'jane@example.com', name: 'Jane Doe' }, item: { id: 'x', title: 'Pro', type: 'subscription' } };
  const r1 = await h.deliver(flat);
  const r2 = await h.deliver(envelope('payment.succeeded', { ...flat, buyer: { email: 'jane@example.com', name: 'Jane' } }));
  assert(r1.body.test && r2.body.test && h.sent.length === 0 && h.db.t.orders.length === 0 && h.db.t.webhook_events.every((e) => e.source === 'commas'), JSON.stringify({ r1, r2 }));
  assert(readEvent(JSON.stringify(flat)).type === 'payment.succeeded', 'flat type read from event_type');
  const ping = await h.deliver({ event_type: 'payment.succeeded', amount: 0, setup_check: true, buyer: { email: 'owner@harbor-roofing.com' } });
  assert(ping.body.test && h.alerts.length === 0, 'a $0 setup ping is a test: ' + JSON.stringify(ping));
});

await check('a flat delivery that looks like a real sale is held and the team is emailed right away (never quietly filed as a test)', async () => {
  const h = harness();
  const flat = { event_type: 'payment.succeeded', transaction_history_id: 'ORD-8F3K-2MQ9-X7LP', amount: 299, buyer: { email: 'owner@harbor-roofing.com', name: 'Dana Harbor' }, item: { id: 'x', title: 'Pro', type: 'subscription' } };
  const r = await h.deliver(flat);
  assert(r.status === 200 && r.body.held && !r.body.test, JSON.stringify(r));
  assert(h.sent.length === 0 && h.db.t.orders.length === 0, 'not acted on before someone checks it');
  assert(h.alerts.length === 1 && /unexpected format/.test(h.alerts[0].subject) && /\$299\.00/.test(h.alerts[0].lines.join(' ')) && /commas-replay/.test(h.alerts[0].lines.join(' ')), JSON.stringify(h.alerts));
  assert(!/harbor-roofing|Dana/.test(JSON.stringify(h.alerts)), 'alerts never carry the customer name or email');
  const saved = h.db.t.webhook_events.find((e) => e.source === 'commas');
  assert(saved && !saved.payload.test && saved.payload.unexpected, 'saved so the replay script can finish it: ' + JSON.stringify(saved?.payload));
});

await check('cancellation, failed renewal, refund and dispute go to the morning report (no customer email)', async () => {
  const h = harness();
  const item = { id: 'NLxj6', title: 'Repair Intro', type: 'subscription' };
  await h.deliver(envelope('subscription.canceled', { buyer, item, subscription: { id: 'qYyEp', status: 'cancelled', end_date: '2027-01-03T21:00:00+00:00', cancellation_reason: 'user_cancel' } }));
  await h.deliver(envelope('subscription.past_due', { buyer, item, subscription: { id: 'qYyEp', status: 'past_due', attempt_number: 1, max_attempts: 4, first_failed_at: '2027-01-03T21:00:00+00:00' } }));
  await h.deliver(envelope('subscription.past_due', { buyer, item, subscription: { id: 'qYyEp', status: 'past_due', attempt_number: 2, max_attempts: 4, first_failed_at: '2027-01-03T21:00:00+00:00' } }));
  await h.deliver(envelope('refund.created', { refund_id: 'd8Kw2', amount: 25, buyer, item }));
  await h.deliver(envelope('dispute.created', { dispute_id: 'dp_1', amount: 497, status: 'needs_response', due_by: '2027-01-20T23:59:59+00:00', buyer, item }));
  const types = h.db.t.webhook_events.filter((e) => e.source === 'ops').map((e) => e.type).sort().join(',');
  assert(types === 'cancellation,dispute,payment_failed,refund', types);
  assert(h.sent.length === 0, 'no flow events for billing notices');
  assert(h.db.t.memberships[0].status === 'past_due', JSON.stringify(h.db.t.memberships));
  const dispute = h.db.t.webhook_events.find((e) => e.type === 'dispute');
  assert(dispute.payload.provider === 'commas' && dispute.payload.due_by && dispute.payload.amount_cents === 49700, JSON.stringify(dispute));
});

await check('if processing fails, the event is still saved, Commas gets 200 (it never retries) and the team gets one alert', async () => {
  const h = harness();
  const db = { ...h.db, async upsert() { throw new Error('db down'); } };
  const r = await h.deliver(firstPayment(), { db });
  assert(r.status === 200 && r.body.ok === false, JSON.stringify(r));
  assert(h.db.t.webhook_events.some((e) => e.source === 'commas') && h.alerts.length === 1 && /not processed/.test(h.alerts[0].subject), JSON.stringify(h.alerts));
  assert(!JSON.stringify(h.alerts).includes('harbor-roofing'), 'alerts never carry the customer email');
});

await check('plan names: the product map wins, then the Commas product title', async () => {
  assert(planFor({ id: 'NLxj6', title: 'Something else' }, { NLxj6: 'Repair Core' }) === 'Repair Core', 'map');
  assert(planFor({ id: 'zzz', title: ' Build Pro ' }, {}) === 'Build Pro', 'title');
  assert(planFor(null) === null, 'none');
});

console.log(failed ? `\n${failed} commas-webhook check(s) failed` : '\nAll commas-webhook checks passed');
process.exit(failed ? 1 : 0);
