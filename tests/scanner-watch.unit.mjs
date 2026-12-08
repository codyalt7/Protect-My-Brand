// Offline checks for the scanner watch (lib/flows/scanner-watch.mjs). Run: npm run test:flows
import { saveScanSession, loadScanSession, scanWatch, scannerOverview, scannerPing, MEANING } from '../lib/flows/scanner-watch.mjs';
import { handleLead } from '../lib/flows/lead.mjs';

let failed = 0;
const check = async (name, fn) => { try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); } };
const assert = (c, m) => { if (!c) throw new Error(m); };

const ENV = { RESEND_API_KEY: 're_test', ALERT_EMAIL: 'team@pmb-test.io', EMAIL_FROM: 'Protect My Brand <pmb@protectmybrand.com>' };
function fakeDb(audits = []) {
  const files = new Map(); const t = { people: [], audits: [...audits] };
  const by = (table, match) => t[table].find((r) => Object.entries(match).every(([k, v]) => r[k] === v));
  return {
    files, t,
    async putObject(bucket, path, body) { files.set(`${bucket}/${path}`, body); return true; },
    async getObject(bucket, path) { return files.get(`${bucket}/${path}`) ?? null; },
    async upsert(table, row, key) { const hit = by(table, { [key]: row[key] }); if (hit) { Object.assign(hit, row); return hit; } const rec = { id: `${table}_${t[table].length + 1}`, created_at: new Date().toISOString(), ...row }; t[table].push(rec); return rec; },
    async selectOne(table, match) { return by(table, match) ?? null; },
    async selectMany(table, q) {
      let rows = [...t[table]];
      if (q.status) rows = rows.filter((r) => r.status === q.status.replace(/^eq\./, ''));
      return rows.slice(0, Number(q.limit || 10));
    },
  };
}
// scanner: { status } for the session endpoint with a token; 401 without; alerts recorded.
function fakeFetch({ scanStatus = 'queued', down = false } = {}) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url, init, body: init.body ? JSON.parse(init.body) : null });
    if (url.includes('/public/free-scan/session')) {
      if (down) throw new TypeError('fetch failed');
      const auth = init.headers?.authorization;
      if (!auth) return { ok: false, status: 401, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({ session_authorized: true, scan: { status: scanStatus, email: 'pat@pmb-test.io' } }) };
    }
    if (url.startsWith('https://api.resend.com')) return { ok: true, status: 200, json: async () => ({ id: 'em_1' }), text: async () => '' };
    return { ok: true, status: 204, json: async () => ({}), text: async () => '' };
  };
  fn.alerts = () => calls.filter((c) => c.url.startsWith('https://api.resend.com')).map((c) => c.body);
  return fn;
}
const step = { sleep: async () => {}, run: async (_id, fn) => fn() };
const leadEvent = { data: { environment: 'production', submission_id: 'sub-7', auditType: 'personal', email: 'pat@pmb-test.io' } };

await check('lead: the scanner session token is saved with the audit (and nothing malformed)', async () => {
  const db = fakeDb(); const f = fakeFetch({ scanStatus: 'queued' });
  const r = await handleLead({ body: { environment: 'production', email: 'pat@pmb-test.io', subject: 'Pat Doe', audit_type: 'personal', submission_id: 'sub-7', scan_session_token: 'tok_abcdefgh123' }, db, send: async () => {}, fetchImpl: f });
  assert(r.status === 202, JSON.stringify(r));
  const s = await loadScanSession(db, 'sub-7');
  assert(s?.token === 'tok_abcdefgh123' && s.environment === 'production' && s.status === 'queued', JSON.stringify(s));
  assert(!(await saveScanSession(db, { submissionId: 'sub-8', token: 'bad token with spaces', environment: 'production' })), 'malformed token saved');
});

await check('watch: a delivered audit raises no alert', async () => {
  const db = fakeDb([{ submission_id: 'sub-7', status: 'completed' }]); const f = fakeFetch();
  const r = await scanWatch({ event: leadEvent, step }, { db, env: ENV, fetchImpl: f });
  assert(r.delivered === true && f.alerts().length === 0, JSON.stringify(r));
});

await check('watch: stuck in "queued" alerts at 12 min, 35 min and 2 h with what it means; no names or emails', async () => {
  const db = fakeDb([{ submission_id: 'sub-7', status: 'requested' }]); const f = fakeFetch({ scanStatus: 'queued' });
  await saveScanSession(db, { submissionId: 'sub-7', token: 'tok_abcdefgh123', environment: 'production' });
  const r = await scanWatch({ event: leadEvent, step }, { db, env: ENV, fetchImpl: f });
  const alerts = f.alerts();
  assert(r.delivered === false && alerts.length === 3, `expected 3 alerts, got ${alerts.length}`);
  assert(/12 minutes/.test(alerts[0].subject) && /35 minutes/.test(alerts[1].subject) && /2 hours/.test(alerts[2].subject), alerts.map((a) => a.subject).join(' | '));
  assert(alerts[0].text.includes('Scanner says: queued') && alerts[0].text.includes(MEANING.queued), alerts[0].text);
  assert(!/pat@|Pat Doe/.test(JSON.stringify(alerts)), 'personal data in an alert');
});

await check('watch: until the handoff is live, a scan the scanner finished counts as delivered (it emails its own PDF)', async () => {
  const db = fakeDb([{ submission_id: 'sub-7', status: 'requested' }]); const f = fakeFetch({ scanStatus: 'completed' });
  await saveScanSession(db, { submissionId: 'sub-7', token: 'tok_abcdefgh123', environment: 'production' });
  const r = await scanWatch({ event: leadEvent, step }, { db, env: ENV, fetchImpl: f });
  assert(r.delivered === true && f.alerts().length === 0, JSON.stringify(r));
});

await check('watch: once the handoff is live, finished but never handed off says so', async () => {
  const db = fakeDb([{ submission_id: 'sub-7', status: 'requested' }]); const f = fakeFetch({ scanStatus: 'completed' });
  await saveScanSession(db, { submissionId: 'sub-7', token: 'tok_abcdefgh123', environment: 'production' });
  await scanWatch({ event: leadEvent, step }, { db, env: { ...ENV, SCAN_HANDOFF_LIVE: '1' }, fetchImpl: f });
  assert(f.alerts()[0].text.includes('never reached our site'), f.alerts()[0].text);
});

await check('watch: scanner unreachable reports the service as DOWN', async () => {
  const db = fakeDb([{ submission_id: 'sub-7', status: 'requested' }]); const f = fakeFetch({ down: true });
  await saveScanSession(db, { submissionId: 'sub-7', token: 'tok_abcdefgh123', environment: 'production' });
  await scanWatch({ event: leadEvent, step }, { db, env: ENV, fetchImpl: f });
  const text = f.alerts()[0].text;
  assert(/Scanner says: unknown/.test(text) && /Scanner service: DOWN/.test(text), text);
});

await check('watch: staging audits are not watched', async () => {
  const f = fakeFetch();
  const r = await scanWatch({ event: { data: { ...leadEvent.data, environment: 'staging' } }, step }, { db: fakeDb(), env: ENV, fetchImpl: f });
  assert(r.skipped && f.alerts().length === 0, JSON.stringify(r));
});

await check('status: scanner up/down, waiting audits with the scanner status; short ids only', async () => {
  const db = fakeDb([
    { submission_id: 'sub-7aaaaaaaaaa', audit_type: 'personal', status: 'requested', created_at: new Date(Date.now() - 50 * 60000).toISOString() },
    { submission_id: 'sub-6bbbbbbbbbb', audit_type: 'business', status: 'completed', created_at: new Date(Date.now() - 3 * 3600000).toISOString(), completed_at: new Date().toISOString() },
  ]);
  await saveScanSession(db, { submissionId: 'sub-7aaaaaaaaaa', token: 'tok_abcdefgh123', environment: 'production' });
  const o = await scannerOverview({ db, fetchImpl: fakeFetch({ scanStatus: 'searching' }) });
  assert(o.scanner.production.up === true && o.scanner.production.http === 401, JSON.stringify(o.scanner));
  assert(o.waiting === 1 && o.audits[0].scanner === 'searching' && o.audits[0].submission === 'sub-7aaa' && o.audits[0].minutes_ago >= 49, JSON.stringify(o.audits));
  assert(o.last_report_delivered, 'last delivered missing');
  const down = await scannerPing({ fetchImpl: fakeFetch({ down: true }) });
  assert(down.up === false && down.error === 'unreachable', JSON.stringify(down));
});

console.log(failed ? `\n${failed} scanner-watch check(s) failed` : '\nAll scanner-watch checks passed');
process.exit(failed ? 1 : 0);
