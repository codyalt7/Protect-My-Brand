// Offline checks for report delivery: the signed hand-off, private links, the
// scan-complete handler and the report flow. Run: npm run test:flows
import { readFileSync } from 'node:fs';
import { signHandoff, verifyHandoff, reportToken, readReportToken } from '../lib/flows/report.mjs';
import { handleScanComplete } from '../lib/flows/scan-complete.mjs';
import { handleScanCheck } from '../lib/flows/scan-check.mjs';
import { reportDelivery } from '../lib/flows/functions.mjs';

let failed = 0;
const check = async (name, fn) => { try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); } };
const assert = (c, m) => { if (!c) throw new Error(m); };

const PLANS = JSON.parse(readFileSync(new URL('../dist/plans.json', import.meta.url), 'utf8'));
const SAMPLE = JSON.parse(readFileSync(new URL('../report-kit/samples/business-build.json', import.meta.url), 'utf8'));
const SECRET = 'handoff-test-secret';
const ENV = { SCAN_HANDOFF_SECRET: SECRET, UNSUBSCRIBE_SECRET: 'link-secret', RESEND_API_KEY: 're_test', PHYSICAL_ADDRESS: '1000 Biscayne Boulevard, Miami, FL 33132', SITE_URL: 'https://site.test.pmb', WHOP_ENVIRONMENT: 'sandbox', PAYMENT_PROVIDER: 'whop', BOOKING_URL: 'https://calendly.com/pmb-test' };

function fakeDb() {
  const t = { people: [], audits: [], reports: [], email_events: [] };
  const files = new Map();
  const by = (table, match) => t[table].find((r) => Object.entries(match).every(([k, v]) => r[k] === v));
  return {
    t, files,
    async insertOnce(table, row) { const rec = { id: `${table}_${t[table].length + 1}`, ...row }; t[table].push(rec); return true; },
    async upsert(table, row, key) { const hit = by(table, { [key]: row[key] }); if (hit) { Object.assign(hit, row); return hit; } const rec = { id: table === 'audits' ? '11111111-2222-4333-8444-555555555555' : `${table}_${t[table].length + 1}`, ...row }; t[table].push(rec); return rec; },
    async update(table, match, patch) { const hit = by(table, match); if (hit) Object.assign(hit, patch); return hit ? [hit] : []; },
    async selectOne(table, match) { return by(table, match) ?? null; },
    async putObject(bucket, path, body) { files.set(`${bucket}/${path}`, body); return true; },
    async getObject(bucket, path) { return files.get(`${bucket}/${path}`) ?? null; },
  };
}
const json = (status, body) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });
function fakeFetch() {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url, body: init.body ? JSON.parse(init.body) : null, init });
    if (url.endsWith('/plans.json')) return json(200, PLANS);
    if (url.startsWith('https://api.resend.com/emails')) return json(200, { id: `em_${calls.length}` });
    return json(404, {});
  };
  fn.emails = () => calls.filter((c) => c.url.startsWith('https://api.resend.com/emails')).map((c) => c.body);
  return fn;
}
const report = (over = {}) => ({ ...structuredClone(SAMPLE), recipient: { email: 'Owner@Harbor-Roofing.io', first_name: 'Dana' }, ...over });
const signed = (obj, secret = SECRET, ts) => { const rawBody = JSON.stringify(obj); return { rawBody, headers: signHandoff(rawBody, secret, ts) }; };

await check('hand-off signatures: valid passes; wrong secret, edited body or a stale timestamp fail', async () => {
  const { rawBody, headers } = signed({ a: 1 });
  assert(verifyHandoff(rawBody, headers, SECRET), 'valid signature refused');
  assert(!verifyHandoff(rawBody, headers, 'other'), 'wrong secret accepted');
  assert(!verifyHandoff(rawBody.replace('1', '2'), headers, SECRET), 'edited body accepted');
  const old = signed({ a: 1 }, SECRET, Math.floor(Date.now() / 1000) - 600);
  assert(!verifyHandoff(old.rawBody, old.headers, SECRET), 'stale timestamp accepted');
  assert(!verifyHandoff(rawBody, headers, ''), 'no secret configured but accepted');
});

await check('private report links open only the audit they were made for', async () => {
  const id = '11111111-2222-4333-8444-555555555555';
  const t = reportToken(id, 's');
  assert(readReportToken(t, 's') === id, 'round trip');
  assert(readReportToken(t, 'x') === null && readReportToken(t.replace('1111', '9999'), 's') === null && readReportToken('../../etc', 's') === null, 'forged token accepted');
});

await check('scan-complete: a valid report is scored, saved privately and handed to the report flow', async () => {
  const db = fakeDb(); const sent = []; const f = fakeFetch();
  const r = await handleScanComplete({ ...signed(report()), env: ENV, db, send: async (...a) => sent.push(a), fetchImpl: f });
  assert(r.status === 202 && r.body.plan === 'Repair Core' && r.body.rule === 'R7', JSON.stringify(r.body).slice(0, 300));
  const a = db.t.audits[0];
  assert(a.submission_id === 'SAMPLE-B-2207' && a.status === 'completed' && a.reputation_score === 49 && a.visibility_score === 30 && a.audit_type === 'business', JSON.stringify(a).slice(0, 300));
  assert(db.t.people[0].email === 'owner@harbor-roofing.io' && db.t.people[0].first_name === 'Dana', 'person not saved');
  for (const f2 of ['report.html', 'email.html', 'email.txt']) assert(db.files.has(`reports/audits/${a.id}/${f2}`), `${f2} not stored`);
  const email = db.files.get(`reports/audits/${a.id}/email.html`).replace(/&#x2F;/g, '/').replace(/&#x3D;/g, '=').replace(/&amp;/g, '&');
  assert(email.includes(`https://site.test.pmb/api/report?t=${a.id}.`), 'report link missing from the email');
  assert(email.includes('https://sandbox.whop.com/checkout/plan_3Gf1ltmZsYWKe'), 'Repair Core checkout link missing from the email');
  assert(email.includes('1000 Biscayne Boulevard'), 'mailing address missing');
  const [name, data, , id] = sent[0];
  assert(name === 'pmb/report.ready' && id === 'report-SAMPLE-B-2207' && data.plan_checkout_url.includes('plan_3Gf1ltmZsYWKe') && data.plan_price === '$2,500/mo', JSON.stringify(data).slice(0, 400));
});

await check('scan-complete: refuses unsigned or invalid reports, and never re-sends a delivered one', async () => {
  const db = fakeDb();
  const bad = signed(report()); bad.headers['x-pmb-signature'] = 'sha256=00';
  assert((await handleScanComplete({ ...bad, env: ENV, db, send: async () => {}, fetchImpl: fakeFetch() })).status === 401, 'unsigned accepted');
  const broken = report(); broken.findings[0].evidence = ['r99'];
  const r = await handleScanComplete({ ...signed(broken), env: ENV, db, send: async () => {}, fetchImpl: fakeFetch() });
  assert(r.status === 422 && r.body.errors.some((e) => /r99/.test(e)) && db.t.audits.length === 0, JSON.stringify(r.body));
  const sent = [];
  await handleScanComplete({ ...signed(report()), env: ENV, db, send: async (...x) => sent.push(x), fetchImpl: fakeFetch() });
  db.t.reports[0].sent_at = '2026-11-30T00:00:00Z';
  const again = await handleScanComplete({ ...signed(report()), env: ENV, db, send: async (...x) => sent.push(x), fetchImpl: fakeFetch() });
  assert(again.status === 200 && again.body.duplicate && sent.length === 1, 'a delivered report was handed off twice');
});

await check('scan-complete: a correction replaces a sent report and sends one corrected email, never before the first', async () => {
  const db = fakeDb(); const sent = [];
  const early = report(); early.correction = { note: 'The score now counts the FTC order.' };
  const refused = await handleScanComplete({ ...signed(early), env: ENV, db, send: async (...x) => sent.push(x), fetchImpl: fakeFetch() });
  assert(refused.status === 409 && sent.length === 0, 'a correction went out before the first report: ' + JSON.stringify(refused.body));
  await handleScanComplete({ ...signed(report()), env: ENV, db, send: async (...x) => sent.push(x), fetchImpl: fakeFetch() });
  db.t.reports[0].sent_at = '2026-11-30T00:00:00Z';
  const fixed = report(); fixed.correction = { note: 'The score now counts the FTC order.' };
  const r = await handleScanComplete({ ...signed(fixed), env: ENV, db, send: async (...x) => sent.push(x), fetchImpl: fakeFetch() });
  assert(r.status === 202 && r.body.corrected && sent.length === 2 && sent[1][0] === 'pmb/report.corrected', 'correction not sent: ' + JSON.stringify(r.body) + ' ' + JSON.stringify(sent.map((x) => x[0])));
  assert(/^Corrected: your private audit/.test(sent[1][1].email_subject), 'subject: ' + sent[1][1].email_subject);
  const stored = [...db.files.entries()].find(([k]) => k.endsWith('/report.html'))?.[1] ?? '';
  assert(stored.includes('Corrected report. It replaces the one we sent earlier: The score now counts the FTC order.'), 'stored report has no correction banner');
  assert(db.t.audits.length === 1 && db.t.audits[0].report.correction, 'the stored audit was not replaced');
});

await check('scan-complete: says what the scanner left out, alerts the team, and can refuse when required', async () => {
  const thin = report(); delete thin.ai_answers; thin.coverage.find((c) => c.category === 'ai').status = 'not_checked';
  for (const x of thin.results) delete x.snippet;
  const alerts = [];
  const r = await handleScanComplete({ ...signed(thin), env: ENV, db: fakeDb(), send: async () => {}, fetchImpl: fakeFetch(), alert: async (a) => alerts.push(a) });
  const keys = r.body.readiness?.missing.map((m) => m.key) ?? [];
  assert(r.status === 202 && r.body.readiness.ready === false, JSON.stringify(r.body).slice(0, 300));
  for (const k of ['ai.checked', 'ai.overview_text', 'ai.assistants', 'ai.assessed', 'serp.snippets']) assert(keys.includes(k), `readiness missed ${k}: ${keys}`);
  const text = alerts[0]?.lines.join('\n') ?? '';
  assert(alerts.length === 1 && /SAMPLE-B-2207/.test(alerts[0].subject) && text.includes('AI assistant') && !/Harbor Point/.test(text + alerts[0].subject), `team alert wrong: ${text}`);
  const full = await handleScanComplete({ ...signed(report({ report_id: 'SAMPLE-B-2208' })), env: ENV, db: fakeDb(), send: async () => {}, fetchImpl: fakeFetch(), alert: async (a) => alerts.push(a) });
  assert(full.status === 202 && full.body.readiness.ready === true && alerts.length === 1, 'a complete report raised an alert');
  const db2 = fakeDb(); const refusedAlerts = []; const sent2 = [];
  const strict = await handleScanComplete({ ...signed(thin), env: { ...ENV, REQUIRE_SCANNER_READY: '1' }, db: db2, send: async (...x) => sent2.push(x), fetchImpl: fakeFetch(), alert: async (a) => refusedAlerts.push(a) });
  assert(strict.status === 422 && strict.body.errors.some((e) => /AI assistant/.test(e)) && db2.t.audits.length === 0 && sent2.length === 0, JSON.stringify(strict.body).slice(0, 300));
  assert(refusedAlerts.length === 1 && /refused/.test(refusedAlerts[0].subject) && /NOT received/.test(refusedAlerts[0].lines.join('\n')), 'no team alert for a refused report');
  const okStrict = await handleScanComplete({ ...signed(report({ report_id: 'SAMPLE-B-2209' })), env: { ...ENV, REQUIRE_SCANNER_READY: '1' }, db: fakeDb(), send: async () => {}, fetchImpl: fakeFetch(), alert: async (a) => refusedAlerts.push(a) });
  assert(okStrict.status === 202 && refusedAlerts.length === 1, 'a complete report was refused');
});

await check('scan-check (test receiver): own secret, full check and render, nothing saved or sent', async () => {
  const CHECK = { ...ENV, SCAN_CHECK_SECRET: 'check-secret' };
  assert((await handleScanCheck({ ...signed(report(), 'check-secret'), env: ENV, fetchImpl: fakeFetch() })).status === 503, 'ran without its own secret');
  assert((await handleScanCheck({ ...signed(report()), env: CHECK, fetchImpl: fakeFetch() })).status === 401, 'accepted the live hand-off secret');
  const f = fakeFetch();
  const r = await handleScanCheck({ ...signed(report(), 'check-secret'), env: CHECK, fetchImpl: f, render: true });
  assert(r.status === 200 && r.body.dry_run && r.body.plan === 'Repair Core' && r.body.rule === 'R7' && r.body.scores.reputation.value === 49 && r.body.readiness.ready, JSON.stringify(r.body).slice(0, 300));
  assert(r.body.files['report.html'].includes('What AI says about you') && /Harbor Point Roofing/.test(r.body.email_subject + r.body.files['email-report.txt']), 'render missing');
  assert(f.emails().length === 0 && f.calls?.length !== 0, 'the test receiver sent email');
  const thin = report(); delete thin.ai_answers;
  const strict = await handleScanCheck({ ...signed(thin, 'check-secret'), env: { ...CHECK, REQUIRE_SCANNER_READY: '1' }, fetchImpl: fakeFetch() });
  assert(strict.status === 422 && strict.body.dry_run && strict.body.errors.some((e) => /AI assistant/.test(e)), 'test receiver does not mirror the live refusal');
  const broken = report(); broken.findings[0].evidence = ['r99'];
  const bad = await handleScanCheck({ ...signed(broken, 'check-secret'), env: CHECK, fetchImpl: fakeFetch() });
  assert(bad.status === 422 && bad.body.errors.some((e) => /r99/.test(e)), JSON.stringify(bad.body).slice(0, 200));
});

await check('report flow: sends the report, stops audit follow-ups, then day 2 and day 5 with the plan checkout', async () => {
  const db = fakeDb(); const sent = []; const f = fakeFetch();
  await handleScanComplete({ ...signed(report()), env: ENV, db, send: async (...a) => sent.push(a), fetchImpl: f });
  const events = [];
  const step = { sleep: async () => {}, run: async (_i, fn) => fn(), sendEvent: async (_i, e) => events.push(e) };
  const res = await reportDelivery({ event: { id: 'ev-r1', name: 'pmb/report.ready', data: sent[0][1] }, step }, { db, env: ENV, fetchImpl: f });
  const e = f.emails();
  assert(res.sent.sent && e.length === 3, `expected 3 emails, got ${e.length}`);
  assert(e[0].subject === 'Your private audit for Harbor Point Roofing is ready' && e[0].to[0] === 'owner@harbor-roofing.io' && !e[0].headers, e[0].subject);
  assert(db.t.reports[0].sent_at && events[0]?.name === 'pmb/report.sent', 'not marked sent or follow-ups not stopped');
  assert(e[1].subject === 'Questions about your audit for Harbor Point Roofing?' && e[1].html.includes('https://calendly.com/pmb-test') && e[1].headers['List-Unsubscribe'], 'day 2 wrong');
  assert(e[2].subject === 'The plan we recommend for Harbor Point Roofing' && e[2].html.includes('Start Repair Core') && e[2].html.includes('plan_3Gf1ltmZsYWKe'), 'day 5 wrong');
});

await check('Commas (default): no Whop links anywhere; checkout links come from the plan list', async () => {
  const env = { ...ENV, PAYMENT_PROVIDER: undefined };
  const db = fakeDb(); const sent = []; const f = fakeFetch();
  const r = await handleScanComplete({ ...signed(report()), env, db, send: async (...a) => sent.push(a), fetchImpl: f });
  assert(r.status === 202 && r.body.plan === 'Repair Core', JSON.stringify(r.body).slice(0, 200));
  const email = db.files.get(`reports/audits/${r.body.audit_id}/email.html`);
  assert(!/whop\.com/.test(email), 'Whop link in a Commas report email');
  assert(sent[0][1].plan_checkout_url === (PLANS.plans.find((p) => p.name === 'Repair Core').checkout_url ?? null), 'checkout link not taken from the plan list');
});

console.log(failed ? `\n${failed} report-delivery check(s) failed` : '\nAll report-delivery checks passed');
process.exit(failed ? 1 : 0);
