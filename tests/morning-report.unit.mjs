// Morning report: what it counts, and that only scanner errors are emailed in real time.
// Run: node tests/morning-report.unit.mjs

import { buildMorningReport, logForReport } from '../lib/flows/morning-report.mjs';
import { handleScannerAlert, isNotice } from '../lib/flows/scanner-alert.mjs';

let failed = 0;
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
async function check(name, fn) {
  try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}

// A small stand-in for the PostgREST client: eq., gte., in.() filters, select ignored.
function fakeDb(seed = {}) {
  const t = { audits: [], reports: [], webhook_events: [], email_events: [], bookings: [], ...seed };
  const match = (row, query) => Object.entries(query).every(([k, v]) => {
    if (['select', 'order', 'limit'].includes(k)) return true;
    const [op, ...rest] = String(v).split('.'); const val = rest.join('.');
    if (op === 'eq') return String(row[k]) === val;
    if (op === 'gte') return String(row[k]) >= val;
    if (op === 'in') return val.replace(/^\(|\)$/g, '').split(',').includes(String(row[k]));
    return true;
  });
  return {
    t,
    async selectMany(table, query = {}) { return (t[table] ?? []).filter((r) => match(r, query)); },
    async insertOnce(table, row) { t[table] = t[table] ?? []; if (t[table].some((r) => r.id === row.id)) return false; t[table].push({ received_at: new Date().toISOString(), ...row }); return true; },
  };
}

const NOW = new Date('2026-12-03T12:00:00Z'); // 7:00 AM Eastern
const at = (h) => new Date(NOW.getTime() - h * 3600000).toISOString();

await check('report: audits requested and delivered, time to the customer, scores, plans, the one not delivered', async () => {
  const db = fakeDb({
    audits: [
      { id: 'a1', submission_id: 'aaaaaaaa-1', audit_type: 'personal', created_at: at(20), reputation_score: 29, recommended_plan: 'Repair Plus' },
      { id: 'a2', submission_id: 'bbbbbbbb-2', audit_type: 'business', created_at: at(10), reputation_score: 92, recommended_plan: 'Build Pro' },
      { id: 'a3', submission_id: 'cccccccc-3', audit_type: 'personal', created_at: at(1) },
      { id: 'old', submission_id: 'dddddddd-4', audit_type: 'personal', created_at: at(30) },
    ],
    reports: [{ audit_id: 'a1', sent_at: new Date(Date.parse(at(20)) + 8 * 60000).toISOString() }, { audit_id: 'a2', sent_at: new Date(Date.parse(at(10)) + 14 * 60000).toISOString() }],
    webhook_events: [{ id: 'k1', source: 'scanner', type: 'free_scan_canary_ok', received_at: at(1.5), payload: {} }],
  });
  const r = await buildMorningReport({ db, now: NOW, env: {} });
  const text = r.lines.join('\n');
  assert(/Requested: 3 \(2 personal, 1 business\)/.test(text), text);
  assert(/Delivered: 2\. Time to the customer: median 11 min, slowest 14 min, 2 over 5 min \(1 over 10 min\)/.test(text), text);
  assert(/Not delivered yet: 1 \(cccccccc/.test(text), text);
  assert(/Reputation scores: 29 to 92/.test(text) && /Repair Plus 1/.test(text) && /Build Pro 1/.test(text), text);
  assert(/SCANNER\nNo errors\.\nDaily check: passed\./.test(text), text);
  assert(r.subject === 'Morning report, Thu, Dec 3: 3 audits, 0 purchases, 0 calls', r.subject);
});

await check('report: purchases with total, billing events, scanner errors and a failed daily check flag the subject', async () => {
  const db = fakeDb({ webhook_events: [] });
  await logForReport(db, { id: 'p1', type: 'purchase', payload: { plan: 'Repair Core', amount_cents: 250000, email: 'pat@pmb-test.io' } });
  await logForReport(db, { id: 'p2', type: 'purchase', payload: { plan: 'Protect Managed', amount_cents: 49700 } });
  await logForReport(db, { id: 'd1', type: 'dispute', payload: { plan: 'Repair Plus', amount_cents: 375000 } });
  await logForReport(db, { id: 's1', source: 'scanner', type: 'not_delivered', payload: { request_id: 'eeeeeeee', reason: '35m' } });
  await logForReport(db, { id: 's2', source: 'scanner', type: 'free_scan_canary', payload: { request_id: '54f59a73', reason: 'owner-frozen_score-above-29' } });
  for (const e of db.t.webhook_events) e.received_at = at(2);
  const r = await buildMorningReport({ db, now: NOW, env: {} });
  const text = r.lines.join('\n');
  assert(/Repair Core \$2,500, pat@pmb-test\.io/.test(text) && /Protect Managed \$497/.test(text) && /Total: \$2,997/.test(text), text);
  assert(/DISPUTE \(respond in Whop\): Repair Plus \$3,750/.test(text), text);
  assert(/Errors \(each was emailed when it happened\): audit not delivered in time 1\n/.test(text), text);
  assert(/Daily check: FAILED: owner-frozen_score-above-29\./.test(text), text);
  assert(/2 purchases/.test(r.subject) && /\(needs a look\)$/.test(r.subject), r.subject);
});

await check('report: Commas renewals and setup fees are marked, disputes say respond in Commas with the deadline, and the Commas note goes once the webhook is set up', async () => {
  const db = fakeDb();
  await logForReport(db, { id: 'c1', type: 'purchase', payload: { plan: 'Build Pro', amount_cents: 99700, provider: 'commas' } });
  await logForReport(db, { id: 'c2', type: 'purchase', payload: { plan: 'Build Pro', amount_cents: 100000, provider: 'commas', setup_fee: true } });
  await logForReport(db, { id: 'c3', type: 'purchase', payload: { plan: 'Repair Intro', amount_cents: 49700, provider: 'commas', renewal: true } });
  await logForReport(db, { id: 'c4', type: 'dispute', payload: { plan: 'Repair Intro', amount_cents: 49700, provider: 'commas', status: 'needs_response', due_by: '2026-12-20T23:59:59+00:00' } });
  for (const e of db.t.webhook_events) e.received_at = at(2);
  const r = await buildMorningReport({ db, now: NOW, env: { COMMAS_WEBHOOK_SECRET: 'x' } });
  const text = r.lines.join('\n');
  assert(/Build Pro \$1,000 \(setup fee\)/.test(text) && /Repair Intro \$497 \(renewal\)/.test(text) && /New plans: 1; renewals and setup fees: 2/.test(text) && /Total: \$2,494/.test(text), text);
  assert(/DISPUTE needs_response \(respond in Commas by Dec 20\): Repair Intro \$497/.test(text), text);
  assert(!/Commas purchases are not recorded yet/.test(text), 'Commas note should go once the webhook secret is set');
});

await check('report: says plainly what is not connected yet, and when the daily check did not run', async () => {
  const r = await buildMorningReport({ db: fakeDb(), now: NOW, env: {} });
  const text = r.lines.join('\n');
  assert(/No audits were requested/.test(text) && /Daily check: no result in the last 24 hours/.test(text), text);
  assert(/Commas purchases are not recorded yet/.test(text) && /Calendly bookings are not recorded yet/.test(text), text);
  const connected = await buildMorningReport({ db: fakeDb(), now: NOW, env: { COMMAS_WEBHOOK_CONNECTED: '1', CALENDLY_WEBHOOK_CONNECTED: '1' } });
  assert(!/not recorded yet/.test(connected.lines.join('\n')), 'notes shown after connecting');
});

await check('scanner alerts: errors are emailed and logged; notices are only logged', async () => {
  const env = { SCANNER_ALERT_SECRET: 's3cret' };
  const headers = { authorization: 'Bearer s3cret' };
  const db = fakeDb(); const sent = [];
  const alert = async (a) => sent.push(a);
  await handleScannerAlert({ body: { kind: 'free_scan_model', request_id: 'abc12345', reason: 'model_http_500' }, headers, env, alert, db });
  await handleScannerAlert({ body: { kind: 'free_scan_canary_ok', reason: 'passed' }, headers, env, alert, db });
  await handleScannerAlert({ body: { kind: 'free_scan_identity_none', request_id: 'abc12345' }, headers, env, alert, db });
  await handleScannerAlert({ body: { kind: 'free_scan_held', request_id: 'abc12345', reason: 'minor' }, headers, env, alert, db });
  await handleScannerAlert({ body: { kind: 'free_scan_held', request_id: 'abc12345', reason: 'automation-off' }, headers, env, alert, db });
  assert(sent.length === 2 && /AI step failed/.test(sent[0].subject) && /held/i.test(sent[1].subject), sent.map((a) => a.subject).join(' | '));
  assert(db.t.webhook_events.map((e) => e.type).join(',') === 'free_scan_model,free_scan_canary_ok,free_scan_identity_none,free_scan_held_notice,free_scan_held', db.t.webhook_events.map((e) => e.type).join(','));
  assert(isNotice('free_scan_canary_ok') && isNotice('free_scan_canary') && !isNotice('free_scan_budget') && !isNotice('free_scan_model'), 'notice rules: the daily check is report-only, customer problems are emailed');
});

console.log(failed ? `\n${failed} morning-report check(s) failed` : '\nAll morning-report checks passed');
process.exit(failed ? 1 : 0);
