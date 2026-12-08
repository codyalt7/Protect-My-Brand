// Offline checks for "Which one is you?": the scanner's signed request, the private
// page, the answer, the status call and the email flow. Run: npm run test:flows
import { signHandoff, verifyHandoff } from '../lib/flows/report.mjs';
import { saveScanSession } from '../lib/flows/scanner-watch.mjs';
import { handleIdentityCheck, handleIdentityStatus, handleIdentityPending, handleIdentityPage, handleIdentityAnswer, identityFlow, identityAnswered, identityKey, identityToken } from '../lib/flows/identity.mjs';

let failed = 0;
const check = async (name, fn) => { try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); } };
const assert = (c, m) => { if (!c) throw new Error(m); };

const LIVE = 'live-secret'; const TEST = 'test-secret'; const LINK = 'link-secret';
const ENV = { SCAN_HANDOFF_SECRET: LIVE, SCAN_CHECK_SECRET: TEST, UNSUBSCRIBE_SECRET: LINK, RESEND_API_KEY: 're_test', SITE_URL: 'https://site.test.pmb', ALERT_EMAIL: 'team@pmb-team.io' };

function fakeDb() {
  const files = new Map();
  return {
    files,
    async putObject(bucket, path, body) { files.set(`${bucket}/${path}`, body); return true; },
    async getObject(bucket, path) { return files.get(`${bucket}/${path}`) ?? null; },
    async selectOne() { return null; },
    async insertOnce() { return true; },
  };
}
function fakeFetch() {
  const calls = [];
  const fn = async (url, init = {}) => { calls.push({ url, init, body: init.body ? JSON.parse(init.body) : null }); return { ok: true, status: 200, json: async () => ({ id: 'em_1' }), text: async () => '{}' }; };
  fn.calls = calls;
  fn.emails = () => calls.filter((c) => c.url.startsWith('https://api.resend.com/emails')).map((c) => c.body);
  return fn;
}
const request = (over = {}) => ({
  report_id: 'SUB-0001-ABCD', recipient: { email: 'Riley@Person-Mail.io', first_name: 'Riley' }, subject: { name: 'Riley Morgan', location: 'Austin, TX' },
  candidates: [
    { id: 'a', title: 'Riley Morgan | Realtor in Columbus, OH', url: 'https://morganhomes.example.com/agents/riley', publisher: 'Morgan Home Group', snippet: 'Helping families buy and sell homes since 2012.', location: 'Columbus, OH' },
    { id: 'b', title: 'Riley Morgan (@rileymorgan.studio)', url: 'https://social.example.com/rileymorgan.studio', snippet: 'Brand designer in Austin.' },
    { id: 'c', title: 'Riley Morgan - Women’s Soccer <script>alert(1)</script>', url: 'https://athletics.example.edu/roster/riley-morgan' },
  ],
  ...over,
});
const signed = (obj, secret = LIVE) => { const rawBody = JSON.stringify(obj); return { rawBody, headers: signHandoff(rawBody, secret) }; };
const tokenFor = (reportId) => identityToken(identityKey(reportId), LINK);

await check('request: validated, saved once, email flow started; duplicates are not re-sent', async () => {
  const db = fakeDb(); const sent = [];
  const bad = await handleIdentityCheck({ ...signed(request({ candidates: [request().candidates[0]] })), env: ENV, db, send: async () => {} });
  assert(bad.status === 422 && bad.body.errors.some((e) => /2 to 8/.test(e)), JSON.stringify(bad.body));
  const http = request(); http.candidates[1].url = 'http://insecure.example.com/x';
  assert((await handleIdentityCheck({ ...signed(http), env: ENV, db, send: async () => {} })).status === 422, 'http link accepted');
  const r = await handleIdentityCheck({ ...signed(request()), env: ENV, db, send: async (...a) => sent.push(a) });
  assert(r.status === 202 && r.body.status === 'pending', JSON.stringify(r.body));
  const rec = JSON.parse(db.files.get(`reports/identity/${identityKey('SUB-0001-ABCD')}.json`));
  assert(rec.status === 'pending' && rec.email === 'riley@person-mail.io' && rec.candidates.length === 3, 'record wrong');
  const [name, data, , id] = sent[0];
  assert(name === 'pmb/identity.requested' && id === `identity-${rec.key}` && data.url === `https://site.test.pmb/api/identity?t=${tokenFor('SUB-0001-ABCD')}`, JSON.stringify(sent[0]).slice(0, 300));
  const again = await handleIdentityCheck({ ...signed(request()), env: ENV, db, send: async (...a) => sent.push(a) });
  assert(again.status === 200 && again.body.duplicate && sent.length === 1, 'a duplicate request emailed again');
});

await check('test secret = dry run: checked and rendered, nothing saved or sent; bad signatures refused', async () => {
  const db = fakeDb(); const sent = [];
  const r = await handleIdentityCheck({ ...signed(request(), TEST), env: ENV, db, send: async (...a) => sent.push(a), render: true });
  assert(r.status === 200 && r.body.dry_run && r.body.email_subject === 'Which Riley Morgan are you?' && db.files.size === 0 && sent.length === 0, JSON.stringify(r.body).slice(0, 200));
  assert(r.body.files['identity.html'].includes('Which Riley Morgan are you?') && !r.body.files['identity.html'].includes('<script>alert'), 'preview missing or unescaped');
  const forged = signed(request(), 'wrong');
  assert((await handleIdentityCheck({ ...forged, env: ENV, db, send: async () => {} })).status === 401, 'forged signature accepted');
});

await check('page: opens only with a valid token; escapes what the scanner sent', async () => {
  const db = fakeDb();
  await handleIdentityCheck({ ...signed(request()), env: ENV, db, send: async () => {} });
  const ok = await handleIdentityPage({ token: tokenFor('SUB-0001-ABCD'), env: ENV, db });
  assert(ok.status === 200 && ok.html.includes('Which Riley Morgan are you?') && ok.html.includes('Morgan Home Group') && ok.html.includes('name="c_b" value="me"'), 'page wrong');
  assert(!ok.html.includes('<script>alert') && ok.html.includes('&lt;script&gt;') && ok.html.includes('noindex'), 'page not escaped or indexable');
  const t = tokenFor('SUB-0001-ABCD');
  assert((await handleIdentityPage({ token: t.slice(0, -2) + 'aa', env: ENV, db })).status === 404, 'tampered token opened the page');
  assert((await handleIdentityPage({ token: tokenFor('OTHER-ID-9'), env: ENV, db })).status === 404, 'unknown question opened');
});

await check('answer: needs a choice; saved once; status call returns it to the scanner', async () => {
  const db = fakeDb(); const sent = [];
  await handleIdentityCheck({ ...signed(request()), env: ENV, db, send: async () => {} });
  const t = tokenFor('SUB-0001-ABCD');
  const empty = await handleIdentityAnswer({ form: new URLSearchParams({ t }), env: ENV, db, send: async (...a) => sent.push(a) });
  assert(empty.status === 422 && /at least one result/.test(empty.html) && sent.length === 0, 'empty answer accepted');
  const both = await handleIdentityAnswer({ form: new URLSearchParams({ t, c_b: 'me', none: 'on' }), env: ENV, db, send: async (...a) => sent.push(a) });
  assert(both.status === 422 && /choose one/.test(both.html), '"me" and "none" both accepted');
  const r = await handleIdentityAnswer({ form: new URLSearchParams({ t, c_a: 'not', c_b: 'me', c_c: 'not', detail: 'Designer at Fieldwork Studio' }), env: ENV, db, send: async (...a) => sent.push(a) });
  assert(r.status === 200 && /that’s all we need/.test(r.html), 'answer not accepted');
  const [name, data] = sent[0];
  assert(name === 'pmb/identity.answered' && JSON.stringify(data.answer) === JSON.stringify({ mine: ['b'], not_mine: ['a', 'c'], none: false, detail: 'Designer at Fieldwork Studio' }), JSON.stringify(data));
  const again = await handleIdentityAnswer({ form: new URLSearchParams({ t, c_a: 'me' }), env: ENV, db, send: async (...a) => sent.push(a) });
  assert(again.status === 200 && sent.length === 1, 'answer changed after it was given');
  const page = await handleIdentityPage({ token: t, env: ENV, db });
  assert(/we have your answer/.test(page.html), 'page does not show the answer was received');
  const st = await handleIdentityStatus({ ...signed({ report_id: 'SUB-0001-ABCD' }), env: ENV, db });
  assert(st.status === 200 && st.body.status === 'answered' && st.body.answer.mine[0] === 'b', JSON.stringify(st.body));
  assert((await handleIdentityStatus({ ...signed({ report_id: 'NOPE-1234' }), env: ENV, db })).status === 404, 'unknown id found');
  assert((await handleIdentityStatus({ ...signed({ report_id: 'SUB-0001-ABCD' }, 'wrong'), env: ENV, db })).status === 401, 'unsigned status read');
});

await check('flow: emails the question once; no reminder and no team alert (the scanner sends the report after a few minutes)', async () => {
  const data = { key: identityKey('SUB-0001-ABCD'), report_id: 'SUB-0001-ABCD', email: 'riley@person-mail.io', first: 'Riley', subject: 'Riley Morgan', url: 'https://site.test.pmb/api/identity?t=x' };
  const f1 = fakeFetch();
  await identityFlow({ event: { data }, step: { run: async (_i, fn) => fn(), waitForEvent: async () => { throw new Error('the flow should not wait'); } } }, { db: fakeDb(), env: ENV, fetchImpl: f1 });
  const emails = f1.emails();
  assert(emails.length === 1 && emails[0].subject === 'Which Riley Morgan are you?', emails.map((e) => e.subject).join(' | '));
  assert(emails[0].html.includes('https://site.test.pmb/api/identity?t=x'), 'link missing from the email');
  assert(/within a few minutes, we send your report anyway/.test(emails[0].text || emails[0].html), 'the email does not say the report comes anyway');
});

await check('answered: signed push to the scanner when configured; "none of these" needs nobody', async () => {
  const f = fakeFetch();
  const env = { ...ENV, SCANNER_IDENTITY_CALLBACK_URL: 'https://scanner.test/identity' };
  const answer = { mine: [], not_mine: ['a', 'b', 'c'], none: true, detail: 'I work at Fieldwork' };
  await identityAnswered({ event: { data: { key: 'k', report_id: 'SUB-0001-ABCD', answer, answered_at: '2026-12-01T10:00:00Z' } }, step: { run: async (_i, fn) => fn() } }, { db: fakeDb(), env, fetchImpl: f });
  const push = f.calls.find((c) => c.url === 'https://scanner.test/identity');
  assert(push && push.init.redirect === 'error' && verifyHandoff(push.init.body, push.init.headers, LIVE) && push.body.answer.none === true, 'callback missing or unsigned');
  assert(f.emails().length === 0, 'a team alert was sent for "none of these"');
});

await check('thank-you page: the scan session token unlocks the answer link, nothing else; wrong token gets nothing', async () => {
  const db = fakeDb();
  const SCAN = 'scan.session-token_0123456789';
  const ask = (body) => handleIdentityPending({ body, env: ENV, db });
  assert((await ask({ submission_id: 'SUB-0001-ABCD' })).status === 400, 'missing token accepted');
  assert((await ask({ submission_id: 'SUB-0001-ABCD', scan_session_token: SCAN })).status === 404, 'unknown audit answered');
  await saveScanSession(db, { submissionId: 'SUB-0001-ABCD', token: SCAN, environment: 'production' });
  const none = await ask({ submission_id: 'SUB-0001-ABCD', scan_session_token: SCAN });
  assert(none.status === 200 && none.body.status === 'none', JSON.stringify(none.body));
  await handleIdentityCheck({ ...signed(request()), env: ENV, db, send: async () => {} });
  const wrong = await ask({ submission_id: 'SUB-0001-ABCD', scan_session_token: SCAN + 'x' });
  assert(wrong.status === 404 && !JSON.stringify(wrong.body).includes('identity?t='), 'wrong token got the link');
  const asked = await ask({ submission_id: 'SUB-0001-ABCD', scan_session_token: SCAN });
  assert(asked.status === 200 && asked.body.status === 'asked' && asked.body.url === `https://site.test.pmb/api/identity?t=${tokenFor('SUB-0001-ABCD')}`, JSON.stringify(asked.body));
  assert(Object.keys(asked.body).sort().join() === 'status,url', 'returned more than the link: ' + Object.keys(asked.body));
  await handleIdentityAnswer({ form: new URLSearchParams({ t: tokenFor('SUB-0001-ABCD'), c_a: 'not', c_b: 'me', c_c: 'not' }), env: ENV, db, send: async () => {} });
  const answered = await ask({ submission_id: 'SUB-0001-ABCD', scan_session_token: SCAN });
  assert(answered.body.status === 'answered' && !answered.body.url, JSON.stringify(answered.body));
});

console.log(failed ? `\n${failed} identity check(s) failed` : '\nAll identity checks passed');
process.exit(failed ? 1 : 0);
