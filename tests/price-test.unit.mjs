// Price test: visits counted only from our pages, the version saved with the audit
// request, and the running result in the morning report.
// Run: node tests/price-test.unit.mjs

import { handleExperimentView, recordExperimentLead, priceTestLines, zScore } from '../lib/flows/experiments.mjs';
import { PRICE_TEST, cleanPriceTest } from '../lib/experiments.mjs';
import { handleLead } from '../lib/flows/lead.mjs';
import { buildMorningReport } from '../lib/flows/morning-report.mjs';

let failed = 0;
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
async function check(name, fn) {
  try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}

function fakeDb(seed = {}) {
  const t = { webhook_events: [], people: [], audits: [], reports: [], email_events: [], bookings: [], ...seed };
  const field = (row, k) => (k.startsWith('payload->>') ? row.payload?.[k.slice(10)] : row[k]);
  const matches = (row, query) => Object.entries(query).every(([k, v]) => {
    if (['select', 'order', 'limit'].includes(k)) return true;
    const [op, ...rest] = String(v).split('.'); const val = rest.join('.');
    if (op === 'eq') return String(field(row, k)) === val;
    if (op === 'gte') return String(field(row, k)) >= val;
    if (op === 'in') return val.replace(/^\(|\)$/g, '').split(',').includes(String(field(row, k)));
    return true;
  });
  return {
    t,
    async insertOnce(table, row) { t[table] = t[table] ?? []; if (t[table].some((r) => r.id === row.id)) return false; t[table].push({ received_at: new Date().toISOString(), ...row }); return true; },
    async upsert(table, row, key) { const hit = t[table].find((r) => r[key] === row[key]); if (hit) { Object.assign(hit, row); return hit; } const rec = { id: `${table}_${t[table].length + 1}`, ...row }; t[table].push(rec); return rec; },
    async selectMany(table, query = {}) { return (t[table] ?? []).filter((r) => matches(r, query)); },
    async count(table, query = {}) { return (t[table] ?? []).filter((r) => matches(r, query)).length; },
  };
}
const ORIGIN = { origin: 'https://www.protectmybrand.com' };
const v = (variant) => ({ test: PRICE_TEST.id, variant });

await check('visits: counted from our pages only, with test, version and path, nothing else', async () => {
  const db = fakeDb();
  const ok = await handleExperimentView({ body: { ...v('hidden'), page: '/lp/page-one/lawsuit' }, headers: ORIGIN, db });
  assert(ok.status === 202 && db.t.webhook_events.length === 1, JSON.stringify(ok));
  const row = db.t.webhook_events[0];
  assert(row.source === 'experiment' && row.type === 'view' && JSON.stringify(Object.keys(row.payload).sort()) === '["page","test","variant"]', JSON.stringify(row));
  assert((await handleExperimentView({ body: { ...v('hidden'), page: '/lp/page-one' }, headers: { origin: 'https://evil.example' }, db })).status === 403, 'foreign origin counted');
  assert((await handleExperimentView({ body: { test: 'other', variant: 'hidden', page: '/lp/page-one' }, headers: ORIGIN, db })).status === 400, 'other test counted');
  assert((await handleExperimentView({ body: { ...v('hidden'), page: '/pricing' }, headers: ORIGIN, db })).status === 400, 'a page outside the test counted');
  assert(cleanPriceTest({ ...v('maybe') }) === null, 'unknown version accepted');
});

await check('audit request: the version is saved with it', async () => {
  const db = fakeDb();
  const fetchImpl = async () => ({ ok: true, status: 200, json: async () => ({ session_authorized: true }) });
  await handleLead({ body: { environment: 'production', email: 'Pat@PMB-test.io', subject: 'Pat Doe', submission_id: 'sub-pt-1', scan_session_token: 'tok', price_test: v('shown') }, db, send: async () => {}, fetchImpl });
  const row = db.t.webhook_events.find((e) => e.source === 'experiment' && e.type === 'lead');
  assert(row && row.payload.variant === 'shown' && row.payload.email === 'pat@pmb-test.io', JSON.stringify(db.t.webhook_events));
  assert(await recordExperimentLead(db, { email: 'x@y.io', submissionId: 's2', priceTest: { test: 'nope', variant: 'shown' } }) === false, 'saved a lead for another test');
});

await check('running result: visits, audits and purchases per version; too early, then a call when the gap is real', async () => {
  const db = fakeDb();
  const add = (type, variant, n, extra = {}) => { for (let i = 0; i < n; i++) db.t.webhook_events.push({ id: `${type}-${variant}-${i}-${Math.random()}`, source: 'experiment', type, received_at: new Date().toISOString(), payload: { ...v(variant), ...extra, ...(type === 'lead' ? { email: `${variant}${i}@x.io` } : {}) } }); };
  add('view', 'shown', 50); add('view', 'hidden', 50); add('lead', 'shown', 5); add('lead', 'hidden', 6);
  let lines = await priceTestLines(db);
  assert(/Price shown: 50 visits, 5 audits \(10\.0%\)/.test(lines.join('\n')) && /Too early to call/.test(lines.join('\n')), lines.join('\n'));
  add('view', 'shown', 450); add('view', 'hidden', 450); add('lead', 'shown', 25); add('lead', 'hidden', 54);
  db.t.webhook_events.push({ id: 'buy1', source: 'ops', type: 'purchase', received_at: new Date().toISOString(), payload: { email: 'hidden3@x.io', amount_cents: 49700 } });
  lines = await priceTestLines(db);
  const text = lines.join('\n');
  assert(/Price hidden: 500 visits, 60 audits \(12\.0%\), 1 purchases \(\$497\)/.test(text), text);
  assert(/Hiding the price gets more audit requests, and the difference is likely real/.test(text), text);
  assert(Math.abs(zScore(30, 500, 60, 500) - 3.31) < 0.01, 'z score');
});

await check('morning report: the price test section is there while the test runs', async () => {
  const r = await buildMorningReport({ db: fakeDb(), now: new Date(), env: {} });
  assert(/PRICE TEST\nRunning since/.test(r.lines.join('\n')), r.lines.join('\n'));
});

console.log(failed ? `\n${failed} price-test check(s) failed` : '\nAll price-test checks passed');
process.exit(failed ? 1 : 0);
