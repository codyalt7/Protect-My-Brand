// Offline checks for the hourly Commas purchase cross-check (lib/flows/commas-reconcile.mjs). Run: npm run test:flows
import { reconcileCommas, missingOrders, GRACE_MS } from '../lib/flows/commas-reconcile.mjs';

let failed = 0;
const check = async (name, fn) => { try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); } };
const assert = (c, m) => { if (!c) throw new Error(m); };

const NOW = Date.parse('2026-12-08T18:00:00Z');
const ago = (minutes) => new Date(NOW - minutes * 60000).toISOString();
const tx = (id, email, minutesAgo, amount = 299) => ({ id, transaction_date: ago(minutesAgo), fan: { id: 'f' + id, name: 'Dana Harbor', email }, product: { id: 'p', title: 'Review & Reputation Management' }, amount, refunds: [] });

function fakeDb(orders = []) {
  const events = [];
  return {
    events,
    async selectMany(table, query) { this.query = query; return table === 'orders' ? orders : []; },
    async selectOne(table, match) { return events.find((e) => e.id === match.id) ?? null; },
    async insertOnce(table, row) { if (events.some((e) => e.id === row.id)) return false; events.push(row); return true; },
  };
}
const commas = (transactions) => async (url, init) => {
  assert(init.headers['x-api-key'] === 'k', 'sends the API key');
  return { ok: true, async json() { return { status: 'success', data: { transactions, pagination: { has_more: false } } }; } };
};

await check('does nothing without a Commas API key', async () => {
  const r = await reconcileCommas({ env: {}, db: fakeDb(), fetchImpl: async () => { throw new Error('should not call'); }, alert: async () => { throw new Error('no'); }, now: NOW });
  assert(r.skipped, JSON.stringify(r));
});

await check('a payment with an order for the same buyer is fine; one without is emailed once, with no name or email', async () => {
  const db = fakeDb([{ created_at: ago(118), people: { email: 'Owner@Harbor-Roofing.com' } }]);
  const alerts = [];
  const payments = [tx(1, 'owner@harbor-roofing.com', 120), tx(2, 'pat@lakeside-dental.com', 90, 997)];
  const env = { COMMAS_API_KEY: 'k' };
  const r1 = await reconcileCommas({ env, db, fetchImpl: commas(payments), alert: async (a) => { alerts.push(a); }, now: NOW });
  const r2 = await reconcileCommas({ env, db, fetchImpl: commas(payments), alert: async (a) => { alerts.push(a); }, now: NOW + 3600000 });
  assert(r1.missing === 1 && r1.alerted === 1 && r2.alerted === 0 && alerts.length === 1, JSON.stringify({ r1, r2, alerts }));
  const text = alerts[0].subject + alerts[0].lines.join(' ');
  assert(/payment 2/.test(text) && /\$997\.00/.test(text) && /Review & Reputation Management/.test(text), text);
  assert(!/lakeside|harbor|Dana/i.test(text), 'no buyer name or email in the alert: ' + text);
  assert(db.query.whop_payment_id === 'like.commas_*' && /people\(email\)/.test(db.query.select), JSON.stringify(db.query));
});

await check('a failed alert email is tried again on the next run', async () => {
  const db = fakeDb();
  const env = { COMMAS_API_KEY: 'k' };
  const payments = [tx(3, 'pat@lakeside-dental.com', 60)];
  let calls = 0;
  await reconcileCommas({ env, db, fetchImpl: commas(payments), alert: async () => { calls++; throw new Error('resend down'); }, now: NOW }).catch(() => {});
  const r = await reconcileCommas({ env, db, fetchImpl: commas(payments), alert: async () => { calls++; }, now: NOW });
  assert(calls === 2 && r.alerted === 1, JSON.stringify({ calls, r }));
});

await check('too recent, too old, $0 and test-address payments are left alone', async () => {
  const payments = [
    tx(4, 'a@real-biz.com', GRACE_MS / 60000 - 5),
    tx(5, 'b@real-biz.com', 73 * 60),
    tx(6, 'c@real-biz.com', 120, 0),
    tx(7, 'jane@example.com', 120),
  ];
  assert(missingOrders(payments, [], { now: NOW }).length === 0, 'flagged something it should not');
});

await check('an order for the same buyer two days away does not cover the payment', async () => {
  const m = missingOrders([tx(8, 'a@real-biz.com', 60)], [{ created_at: ago(60 * 48), people: { email: 'a@real-biz.com' } }], { now: NOW });
  assert(m.length === 1, JSON.stringify(m));
});

console.log(failed ? `\n${failed} commas-reconcile check(s) failed` : '\nAll commas-reconcile checks passed');
process.exit(failed ? 1 : 0);
