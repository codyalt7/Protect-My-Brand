// Offline checks for server-side GA4 events (lib/flows/ga4.mjs). Run: npm run test:flows
import { saveClientId, ga4Event } from '../lib/flows/ga4.mjs';
import { handleLead } from '../lib/flows/lead.mjs';
import { identityAnswered } from '../lib/flows/identity.mjs';

let failed = 0;
const check = async (name, fn) => { try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); } };
const assert = (c, m) => { if (!c) throw new Error(m); };

const ENV = { GA4_MEASUREMENT_ID: 'G-TEST123', GA4_API_SECRET: 'mp-secret' };
function fakeDb() {
  const files = new Map(); const t = { people: [], audits: [] };
  const by = (table, match) => t[table].find((r) => Object.entries(match).every(([k, v]) => r[k] === v));
  return {
    files, t,
    async putObject(bucket, path, body) { files.set(`${bucket}/${path}`, body); return true; },
    async getObject(bucket, path) { return files.get(`${bucket}/${path}`) ?? null; },
    async upsert(table, row, key) { const hit = by(table, { [key]: row[key] }); if (hit) { Object.assign(hit, row); return hit; } const rec = { id: `${table}_${t[table].length + 1}`, ...row }; t[table].push(rec); return rec; },
    async selectOne(table, match) { return by(table, match) ?? null; },
  };
}
function fakeFetch() {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url, body: init.body ? JSON.parse(init.body) : null });
    if (url.includes('/public/free-scan/session')) return { ok: true, status: 200, json: async () => ({ session_authorized: true }) };
    return { ok: true, status: 204, json: async () => ({}), text: async () => '' };
  };
  fn.ga = () => calls.filter((c) => c.url.startsWith('https://www.google-analytics.com/mp/collect'));
  return fn;
}

await check('client ID: only a well-formed GA ID is kept', async () => {
  const db = fakeDb();
  assert(!(await saveClientId(db, 'sub-1', 'GA1.1.123.456')) && !(await saveClientId(db, 'sub-1', '<script>')) && !(await saveClientId(db, '', '123456789.1700000000')), 'malformed ID kept');
  assert(await saveClientId(db, 'sub-1', '123456789.1700000000') && db.files.size === 1, 'valid ID not kept');
});

await check('events: sent with the visit\'s client ID; skipped without config or without an ID; never personal data', async () => {
  const db = fakeDb(); const f = fakeFetch();
  await saveClientId(db, 'sub-1', '123456789.1700000000');
  assert((await ga4Event({ env: {}, fetchImpl: f, db, submissionId: 'sub-1', name: 'pmb_report_sent' })).skipped === 'ga4-not-configured', 'sent without config');
  assert((await ga4Event({ env: ENV, fetchImpl: f, db, submissionId: 'sub-unknown', name: 'pmb_report_sent' })).skipped === 'no-client-id', 'sent without a client ID');
  const r = await ga4Event({ env: ENV, fetchImpl: f, db, submissionId: 'sub-1', name: 'purchase', params: { value: 2500, currency: 'USD', transaction_id: 'pay_1' } });
  const [call] = f.ga();
  assert(r.sent === 204 && call.url.includes('measurement_id=G-TEST123') && call.url.includes('api_secret=mp-secret'), JSON.stringify(r));
  assert(call.body.client_id === '123456789.1700000000' && call.body.events[0].name === 'purchase' && call.body.events[0].params.value === 2500, JSON.stringify(call.body));
  assert(!/@|Pat|Doe/.test(JSON.stringify(call.body)), 'personal data in a GA4 event');
  const broken = await ga4Event({ env: ENV, fetchImpl: async () => { throw new Error('down'); }, db, submissionId: 'sub-1', name: 'x' });
  assert(broken.skipped === 'error', 'a GA4 failure threw');
});

await check('lead: the browser\'s GA client ID is saved with the audit request', async () => {
  const db = fakeDb(); const f = fakeFetch();
  const body = { environment: 'production', email: 'pat@pmb-test.io', subject: 'Pat Doe', audit_type: 'personal', submission_id: 'sub-9', scan_session_token: 'tok', ga_client_id: '987654321.1700000001' };
  const r = await handleLead({ body, db, send: async () => {}, fetchImpl: f });
  assert(r.status === 202, JSON.stringify(r));
  await ga4Event({ env: ENV, fetchImpl: f, db, submissionId: 'sub-9', name: 'pmb_report_viewed' });
  assert(f.ga()[0]?.body.client_id === '987654321.1700000001', 'client ID not linked to the lead');
});

await check('"Which one is you?" answered reaches GA4', async () => {
  const db = fakeDb(); const f = fakeFetch();
  await saveClientId(db, 'SUB-0001', '111111111.1700000002');
  await identityAnswered({ event: { data: { key: 'k', report_id: 'SUB-0001', answer: { mine: ['a'], not_mine: [], none: false, detail: '' } } }, step: { run: async (_i, fn) => fn() } }, { db, env: ENV, fetchImpl: f });
  assert(f.ga()[0]?.body.events[0].name === 'pmb_identity_answered', 'identity event missing');
});

console.log(failed ? `\n${failed} ga4 check(s) failed` : '\nAll ga4 checks passed');
process.exit(failed ? 1 : 0);
