// Affiliate tracking (Glitchy): partner values saved with the audit request, one
// postback per purchase, nothing without a partner click or without the setting.
// Run: node tests/affiliate.unit.mjs

import { cleanAffiliate, postbackUrl, recordAffiliateLead, firePostback, findAffiliate } from '../lib/flows/affiliate.mjs';
import { handleLead } from '../lib/flows/lead.mjs';
import { purchaseOnboarding } from '../lib/flows/functions.mjs';

let failed = 0;
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
async function check(name, fn) {
  try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}

// A test template: the real URL and its token live only in Vercel (GLITCHY_POSTBACK_URL).
const TEMPLATE = 'https://api.glitchy.example/api/aff_lsr?affiliate_id={sub1}&offer_id={sub2}&transaction_id={sub3}&source={sub4}&sale_amount={payout_amount}&security_token=test-token';

function fakeDb(seed = {}) {
  const t = { webhook_events: [], people: [], audits: [], orders: [], email_events: [], memberships: [], ...seed };
  const by = (table, match) => (t[table] ?? []).find((r) => Object.entries(match).every(([k, v]) => r[k] === v));
  const matches = (row, query) => Object.entries(query).every(([k, v]) => {
    if (['select', 'order', 'limit'].includes(k)) return true;
    const [op, ...rest] = String(v).split('.'); const val = rest.join('.');
    const field = k === 'payload->>email' ? row.payload?.email : row[k];
    if (op === 'eq') return String(field) === val;
    if (op === 'gte') return String(field) >= val;
    return true;
  });
  return {
    t,
    async insertOnce(table, row) { t[table] = t[table] ?? []; if (row.id !== undefined && by(table, { id: row.id })) return false; t[table].push({ received_at: new Date().toISOString(), ...row }); return true; },
    async upsert(table, row, key) { const hit = by(table, { [key]: row[key] }); if (hit) { Object.assign(hit, row); return hit; } const rec = { id: `${table}_${t[table].length + 1}`, ...row }; t[table].push(rec); return rec; },
    async update(table, match, patch) { const hit = by(table, match); if (hit) Object.assign(hit, patch); return hit ? [hit] : []; },
    async selectOne(table, match) { return by(table, match) ?? null; },
    async selectMany(table, query = {}) { return (t[table] ?? []).filter((r) => matches(r, query)).sort((a, b) => String(b.received_at).localeCompare(String(a.received_at))); },
  };
}
function fakeFetch(status = 200) {
  const calls = [];
  const fn = async (url) => {
    calls.push(String(url));
    if (String(url).includes('/public/free-scan/session')) return { ok: true, status: 200, json: async () => ({ session_authorized: true }) };
    if (String(url).includes('glitchy')) return { ok: status < 400, status, json: async () => ({}) };
    if (String(url).includes('resend.com')) return { ok: true, status: 200, json: async () => ({ id: 'em' }), text: async () => '{}' };
    return { ok: false, status: 404, json: async () => ({}) };
  };
  fn.calls = calls;
  return fn;
}

await check('partner values: only sub1-sub4, safe characters, a time stamp', async () => {
  const a = cleanAffiliate({ sub1: 'aff123', sub2: 'off-9', sub3: 'tx_ABC.1', sub4: 'x"><script>', other: 'no' });
  assert(a.sub1 === 'aff123' && a.sub2 === 'off-9' && a.sub3 === 'tx_ABC.1' && !a.sub4 && !a.other && a.at, JSON.stringify(a));
  assert(cleanAffiliate({}) === null && cleanAffiliate(null) === null, 'empty should be null');
});

await check('postback URL: placeholders filled and encoded, amount in dollars, token kept', async () => {
  const url = postbackUrl(TEMPLATE, { sub1: 'aff123', sub2: 'off9', sub3: 'tx:1', sub4: 'fb' }, 249700);
  assert(url === 'https://api.glitchy.example/api/aff_lsr?affiliate_id=aff123&offer_id=off9&transaction_id=tx%3A1&source=fb&sale_amount=2497.00&security_token=test-token', url);
  assert(postbackUrl('', {}, 1) === null && postbackUrl('http://insecure', {}, 1) === null, 'needs an https template');
});

await check('lead: partner values from the form are saved with the email', async () => {
  const db = fakeDb();
  const r = await handleLead({ body: { environment: 'production', email: 'Pat@PMB-test.io', subject: 'Pat Doe', audit_type: 'personal', submission_id: 'sub-aff-1', scan_session_token: 'tok', affiliate: { sub1: 'aff123', sub2: 'off9', sub3: 'tx1', sub4: 'fb' } }, db, send: async () => {}, fetchImpl: fakeFetch() });
  assert(r.status === 202, JSON.stringify(r));
  const row = db.t.webhook_events.find((e) => e.source === 'affiliate' && e.type === 'lead');
  assert(row && row.payload.email === 'pat@pmb-test.io' && row.payload.sub3 === 'tx1', JSON.stringify(db.t.webhook_events));
  const plain = fakeDb();
  await handleLead({ body: { environment: 'production', email: 'sam@pmb-test.io', subject: 'Sam Doe', submission_id: 'sub-2', scan_session_token: 'tok' }, db: plain, send: async () => {}, fetchImpl: fakeFetch() });
  assert(!plain.t.webhook_events.some((e) => e.source === 'affiliate'), 'saved partner values for a visitor without any');
});

await check('postback: sent once for a partner purchase, never twice, failed ones retried', async () => {
  const db = fakeDb();
  await recordAffiliateLead(db, { email: 'pat@pmb-test.io', submissionId: 'sub-aff-1', affiliate: { sub1: 'aff123', sub2: 'off9', sub3: 'tx1', sub4: 'fb' } });
  const env = { GLITCHY_POSTBACK_URL: TEMPLATE };
  const down = fakeFetch(503);
  let threw = false;
  try { await firePostback({ db, env, fetchImpl: down, paymentId: 'pay_1', email: 'PAT@pmb-test.io', amountCents: 250000 }); } catch { threw = true; }
  assert(threw && down.calls.length === 1, 'a failed postback should throw so the step retries');
  const up = fakeFetch(200);
  const r = await firePostback({ db, env, fetchImpl: up, paymentId: 'pay_1', email: 'pat@pmb-test.io', amountCents: 250000 });
  assert(r.sent && up.calls.length === 1 && up.calls[0].includes('transaction_id=tx1') && up.calls[0].includes('sale_amount=2500.00'), JSON.stringify(r) + up.calls.join());
  const again = await firePostback({ db, env, fetchImpl: up, paymentId: 'pay_1', email: 'pat@pmb-test.io', amountCents: 250000 });
  assert(again.skipped === 'already-sent' && up.calls.length === 1, 'sent twice');
  const stranger = await firePostback({ db, env, fetchImpl: up, paymentId: 'pay_2', email: 'other@pmb-test.io', amountCents: 49700 });
  assert(stranger.skipped === 'no-affiliate' && up.calls.length === 1, 'a purchase without a partner click was reported');
  const off = await firePostback({ db, env: {}, fetchImpl: up, paymentId: 'pay_3', email: 'pat@pmb-test.io', amountCents: 1 });
  assert(off.skipped === 'not-configured', 'sent without the setting');
});

await check('postback: only inside the 30-day window', async () => {
  const db = fakeDb();
  await recordAffiliateLead(db, { email: 'pat@pmb-test.io', submissionId: 'sub-old', affiliate: { sub3: 'tx-old' } });
  db.t.webhook_events[0].received_at = new Date(Date.now() - 40 * 86400000).toISOString();
  assert(await findAffiliate(db, 'pat@pmb-test.io') === null, 'a 40-day-old click still counted');
});

await check('purchase flow: a new purchase from a partner link fires the postback', async () => {
  const db = fakeDb({ people: [{ id: 'p1', email: 'pat@pmb-test.io', first_name: 'Pat' }], orders: [{ id: 'o1', amount_cents: 99700 }] });
  await recordAffiliateLead(db, { email: 'pat@pmb-test.io', submissionId: 'sub-aff-1', affiliate: { sub1: 'aff123', sub3: 'tx9' } });
  const f = fakeFetch(200);
  const step = { sleep: async () => {}, run: async (_id, fn) => fn() };
  await purchaseOnboarding({ event: { id: 'ev-aff', name: 'pmb/purchase.completed', data: { email: 'pat@pmb-test.io', person_id: 'p1', order_id: 'o1', plan_name: 'Build Pro', billing_reason: 'subscription_create', whop_payment_id: 'pay_9' } }, step },
    { db, env: { RESEND_API_KEY: 're', UNSUBSCRIBE_SECRET: 'x', PHYSICAL_ADDRESS: '1 Test St', SITE_URL: 'https://example.com', GLITCHY_POSTBACK_URL: TEMPLATE, PAYMENT_PROVIDER: 'whop', WHOP_ENVIRONMENT: 'sandbox' }, fetchImpl: f }).catch(() => null);
  const back = f.calls.filter((u) => u.includes('glitchy'));
  assert(back.length === 1 && back[0].includes('transaction_id=tx9') && back[0].includes('sale_amount=997.00'), f.calls.join(' | '));
  const purchase = db.t.webhook_events.find((e) => e.type === 'purchase');
  assert(purchase && purchase.payload.affiliate === 'glitchy', JSON.stringify(purchase));
});

console.log(failed ? `\n${failed} affiliate check(s) failed` : '\nAll affiliate checks passed');
process.exit(failed ? 1 : 0);
