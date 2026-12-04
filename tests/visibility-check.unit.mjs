// Free Google + AI visibility check (/local): saved, emailed to the lead inbox
// with the requester as Reply-To, bots and foreign posts dropped, bad input refused.
// Run: node tests/visibility-check.unit.mjs

import { handleVisibilityCheck, cleanRequest, leadInbox } from '../lib/flows/visibility-check.mjs';

let failed = 0;
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
async function check(name, fn) {
  try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); }
}
function fakeDb() {
  const t = { webhook_events: [] };
  return { t, async insertOnce(table, row) { t[table].push(row); return true; } };
}
function fakeFetch(status = 200) {
  const calls = [];
  const fn = async (url, init) => { calls.push({ url, body: JSON.parse(init.body) }); return { ok: status < 400, status, json: async () => ({ id: 'em_1' }) }; };
  fn.calls = calls;
  return fn;
}
const ENV = { RESEND_API_KEY: 're_test' };
const ORIGIN = { origin: 'https://www.protectmybrand.com' };
const good = { name: 'Dana Lee', business: 'Harbor Point Roofing', link: 'harborpoint.example', email: 'Dana@Harbor.example', phone: '(813) 555-0100', started: String(Date.now() - 20000) };

await check('a request is saved and emailed to the lead inbox, Reply-To the requester', async () => {
  const db = fakeDb(); const f = fakeFetch();
  const r = await handleVisibilityCheck({ body: good, headers: ORIGIN, db, env: ENV, fetchImpl: f });
  assert(r.status === 202 && r.body.emailed === true, JSON.stringify(r));
  const row = db.t.webhook_events[0];
  assert(row.source === 'lead' && row.type === 'visibility_check' && row.payload.business === 'Harbor Point Roofing' && row.payload.link === 'https://harborpoint.example' && row.payload.email === 'dana@harbor.example', JSON.stringify(row));
  const mail = f.calls[0].body;
  assert(mail.to[0] === 'pmb@protectmybrand.com' && mail.reply_to === 'dana@harbor.example' && /Harbor Point Roofing/.test(mail.subject) && /\(813\) 555-0100/.test(mail.text), JSON.stringify(mail));
  assert(leadInbox({ LEAD_INBOX: 'leads@example.com' }) === 'leads@example.com', 'LEAD_INBOX overrides the inbox');
});

await check('phone is optional; missing or bad fields are refused with the field names', async () => {
  assert(cleanRequest({ ...good, phone: '' }).problems.length === 0, 'phone should be optional');
  const r = await handleVisibilityCheck({ body: { name: '', business: 'X', link: 'not a link', email: 'nope' }, headers: ORIGIN, db: fakeDb(), env: ENV, fetchImpl: fakeFetch() });
  assert(r.status === 400 && ['name', 'link', 'email'].every((k) => r.body.fields.includes(k)), JSON.stringify(r));
});

await check('bots and other sites get nothing saved or sent', async () => {
  const db = fakeDb(); const f = fakeFetch();
  const honeypot = await handleVisibilityCheck({ body: { ...good, company: 'spam' }, headers: ORIGIN, db, env: ENV, fetchImpl: f });
  const tooFast = await handleVisibilityCheck({ body: { ...good, started: String(Date.now() - 500) }, headers: ORIGIN, db, env: ENV, fetchImpl: f });
  const foreign = await handleVisibilityCheck({ body: good, headers: { origin: 'https://evil.example' }, db, env: ENV, fetchImpl: f });
  assert(honeypot.status === 202 && tooFast.status === 202 && foreign.status === 403 && db.t.webhook_events.length === 0 && f.calls.length === 0, 'something was saved or sent');
});

await check('if the email fails, the request is still saved (and listed in the morning report)', async () => {
  const db = fakeDb();
  const r = await handleVisibilityCheck({ body: good, headers: ORIGIN, db, env: ENV, fetchImpl: fakeFetch(500) });
  assert(r.status === 202 && r.body.emailed === false && db.t.webhook_events.length === 1, JSON.stringify(r));
});

console.log(failed ? `\n${failed} visibility-check check(s) failed` : '\nAll visibility-check checks passed');
process.exit(failed ? 1 : 0);
