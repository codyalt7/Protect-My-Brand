// Offline checks for the lead, purchase and billing flows and their emails.
// Run: npm run test:flows
import { readFileSync, existsSync } from 'node:fs';
import { handleLead, firstNameFor } from '../lib/flows/lead.mjs';
import { renderEmail, sendEmail } from '../lib/flows/email.mjs';
import { settings } from '../lib/flows/settings.mjs';
import { unsubscribeToken, readUnsubscribeToken } from '../lib/flows/unsubscribe.mjs';
import * as M from '../lib/flows/messages.mjs';
import { leadFollowUp, purchaseOnboarding, paymentFailed, billingAlert } from '../lib/flows/functions.mjs';

let failed = 0;
const check = async (name, fn) => { try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); } };
const assert = (c, m) => { if (!c) throw new Error(m); };

function fakeDb(seed = {}) {
  const t = { people: [], audits: [], email_events: [], memberships: [], orders: [], webhook_events: [], ...seed };
  const by = (table, match) => t[table].find((r) => Object.entries(match).every(([k, v]) => r[k] === v));
  return {
    t,
    async insertOnce(table, row) { if (row.id !== undefined && by(table, { id: row.id })) return false; t[table].push(row); return true; },
    async upsert(table, row, key) { const hit = by(table, { [key]: row[key] }); if (hit) { Object.assign(hit, row); return hit; } const rec = { id: `${table}_${t[table].length + 1}`, ...row }; t[table].push(rec); return rec; },
    async update(table, match, patch) { const hit = by(table, match); if (hit) Object.assign(hit, patch); return hit ? [hit] : []; },
    async selectOne(table, match) { return by(table, match) ?? null; },
  };
}
const json = (status, body) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });
const PLANS = existsSync(new URL('../dist/plans.json', import.meta.url)) ? JSON.parse(readFileSync(new URL('../dist/plans.json', import.meta.url), 'utf8')) : null;

/** Records Resend calls; serves plans.json; answers the scanner session check. */
function fakeFetch({ session = { session_authorized: true } } = {}) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url, init, body: init.body ? JSON.parse(init.body) : null });
    if (url.startsWith('https://api.resend.com/emails')) return json(200, { id: `em_${calls.length}` });
    if (url.endsWith('/plans.json')) return json(200, PLANS);
    if (url.includes('/public/free-scan/session')) return session === null ? json(401, {}) : json(200, session);
    return json(404, {});
  };
  fn.calls = calls;
  fn.emails = () => calls.filter((c) => c.url.startsWith('https://api.resend.com/emails')).map((c) => c.body);
  return fn;
}
const step = { sleep: async () => {}, run: async (_id, fn) => fn() };
const ENV = { RESEND_API_KEY: 're_test', UNSUBSCRIBE_SECRET: 'unit-secret', PHYSICAL_ADDRESS: '1 Test Street, Miami, FL 33101', ALERT_EMAIL: 'team@pmb-test.io', SITE_URL: 'https://example.com', WHOP_ENVIRONMENT: 'sandbox', PAYMENT_PROVIDER: 'whop' };
const lead = { environment: 'production', email: 'Pat@PMB-test.io', subject: 'Pat Doe', audit_type: 'personal', submission_id: 'sub-1', scan_session_token: 'tok' };

// ---------- Lead endpoint ----------

await check('lead: stored and handed to the flows only after the scanner confirms the scan session', async () => {
  const db = fakeDb(); const sent = []; const f = fakeFetch();
  const r = await handleLead({ body: lead, db, send: async (...a) => sent.push(a), fetchImpl: f });
  assert(r.status === 202 && r.body.stored, JSON.stringify(r));
  assert(f.calls[0].url === 'https://fabulous-comfort-production-e923.up.railway.app/public/free-scan/session' && f.calls[0].init.headers.authorization === 'Bearer tok', 'session check wrong');
  assert(f.calls[0].init.headers.origin === 'https://www.protectmybrand.com', 'scanner needs an allowed origin: ' + f.calls[0].init.headers.origin);
  const f2 = fakeFetch();
  await handleLead({ body: { ...lead, environment: 'staging', submission_id: 'sub-st' }, db: fakeDb(), send: async () => {}, fetchImpl: f2, origin: 'https://protect-my-brand-v2.vercel.app' });
  assert(f2.calls[0].url.startsWith('https://fabulous-comfort-staging.up.railway.app/') && f2.calls[0].init.headers.origin === 'https://protect-my-brand-v2.vercel.app', 'staging origin wrong');
  const f3 = fakeFetch();
  await handleLead({ body: { ...lead, environment: 'staging', submission_id: 'sub-st2' }, db: fakeDb(), send: async () => {}, fetchImpl: f3, origin: 'https://evil.example' });
  assert(f3.calls[0].init.headers.origin === 'https://protect-my-brand-v2.vercel.app', 'unknown origin passed through');
  assert(db.t.people[0].email === 'pat@pmb-test.io' && db.t.people[0].first_name === 'Pat', JSON.stringify(db.t.people));
  assert(db.t.audits[0].submission_id === 'sub-1' && db.t.audits[0].audit_type === 'personal' && db.t.audits[0].status === 'requested', JSON.stringify(db.t.audits));
  assert(sent.length === 1 && sent[0][0] === 'pmb/lead.created' && sent[0][3] === 'lead-sub-1' && sent[0][1].first === 'Pat', JSON.stringify(sent));
});

await check('lead: refused when the scanner does not confirm the session, or the email differs', async () => {
  for (const session of [null, { session_authorized: false }, { session_authorized: true, scan: { email: 'other@pmb-test.io' } }]) {
    const db = fakeDb(); const sent = [];
    const r = await handleLead({ body: lead, db, send: async (...a) => sent.push(a), fetchImpl: fakeFetch({ session }) });
    assert(r.status === 401 && db.t.people.length === 0 && sent.length === 0, `stored a forged lead: ${JSON.stringify(session)}`);
  }
});

await check('lead: bad input is rejected; no scan session means nothing is stored', async () => {
  const db = fakeDb();
  assert((await handleLead({ body: { ...lead, email: 'nope' }, db, send: async () => {} })).status === 400, 'bad email accepted');
  assert((await handleLead({ body: { ...lead, environment: 'preview' }, db, send: async () => {} })).status === 400, 'preview host accepted');
  const r = await handleLead({ body: { ...lead, scan_session_token: '' }, db, send: async () => {}, fetchImpl: fakeFetch() });
  assert(r.status === 202 && r.body.stored === false && db.t.people.length === 0, JSON.stringify(r));
  assert(firstNameFor('Acme Roofing LLC', 'personal') === '' && firstNameFor('Pat Doe', 'business') === '' && firstNameFor('dr. pat', 'personal') === 'dr', 'first-name rule');
});

// ---------- Emails ----------

await check('every flow email: no banned language, a footer reason, https links only', async () => {
  const s = settings(ENV);
  const BANNED = ['act now', 'last chance', 'countdown', 'before it is too late', "before it's too late", 'expires tonight', 'only today', 'we bury', 'bury it',
    'we will get it taken down', 'we will remove', 'we can remove anything', 'we control google', 'guaranteed removal', 'guaranteed ranking', 'guarantee', 'say what you want',
    'leverage', 'supercharge', 'navigate', 'realm', 'landscape', 'testament to', 'dive in', 'embark', 'foster', 'robust', 'seamless'];
  const protect = { name: 'Protect Managed', price: '$497', per: '/mo', scope: 'Monitoring, alerts and human review for one name or brand', cancellation: 'Cancel any time' };
  const msgs = [
    ...['personal', 'business'].flatMap((auditType) => [M.leadDay1, M.leadDay3, M.leadDay7].map((f) => f({ first: 'Pat', subject: 'Pat Doe', auditType }, s))),
    M.welcome({ first: 'Pat', plan: 'Repair Core' }, s), M.welcome({ first: '', plan: 'Repair Core' }, { ...s, bookingUrl: 'https://cal.example.com/b' }),
    M.protectOffer({ first: 'Pat', plan: 'Repair Core', protect, checkoutUrl: 'https://whop.com/checkout/x' }, s),
    M.paymentFailed({ first: 'Pat', plan: 'Repair Core', recoveryUrl: 'https://whop.com/r/x' }, s), M.paymentFailed({ plan: null }, s),
  ];
  for (const m of msgs) {
    const { html, text } = renderEmail(m, s, { unsubscribe: 'https://example.com/api/unsubscribe?t=x' });
    const low = `${m.subject} ${text}`.toLowerCase();
    for (const b of BANNED) assert(!low.includes(b), `${m.kind}: banned "${b}"`);
    assert(m.reason && text.includes(m.reason), `${m.kind}: no footer reason`);
    for (const [, url] of html.matchAll(/href="([^"]+)"/g)) assert(/^(https:\/\/|mailto:)/.test(url), `${m.kind}: link ${url}`);
    assert(!/\{\{|undefined|null/.test(text), `${m.kind}: unfilled text`);
  }
});

await check('email text is escaped: names cannot inject markup', async () => {
  const s = settings(ENV);
  const { html } = renderEmail(M.leadDay1({ first: '<b>x', subject: '<script>alert(1)</script>', auditType: 'personal' }, s), s);
  assert(!html.includes('<script>') && html.includes('&lt;script&gt;'), 'not escaped');
});

await check('marketing email needs a mailing address and respects unsubscribe; receipts-type email does not', async () => {
  const s = settings(ENV); const msg = M.leadDay1({ first: 'Pat', subject: 'Pat Doe' }, s);
  let f = fakeFetch();
  let r = await sendEmail({ env: { ...ENV, PHYSICAL_ADDRESS: '' }, db: fakeDb(), to: 'pat@pmb-test.io', msg, kind: 'lead_d1', marketing: true, fetchImpl: f });
  assert(r.skipped === 'no-mailing-address' && f.emails().length === 0, JSON.stringify(r));
  r = await sendEmail({ env: ENV, db: fakeDb({ people: [{ id: 'p1', email: 'pat@pmb-test.io', unsubscribed_at: '2026-11-30T00:00:00Z' }] }), to: 'pat@pmb-test.io', msg, kind: 'lead_d1', marketing: true, fetchImpl: f });
  assert(r.skipped === 'unsubscribed' && f.emails().length === 0, JSON.stringify(r));
  const db = fakeDb();
  r = await sendEmail({ env: ENV, db, to: 'Pat@pmb-test.io', msg, kind: 'lead_d1', marketing: true, fetchImpl: f, idempotencyKey: 'k1' });
  const e = f.emails()[0];
  assert(r.sent && e.to[0] === 'pat@pmb-test.io' && e.from === 'Protect My Brand <pmb@mail.protectmybrand.com>' && e.reply_to === 'pmb@protectmybrand.com', JSON.stringify(e));
  assert(e.headers['List-Unsubscribe'].includes('/api/unsubscribe?t=') && e.headers['List-Unsubscribe-Post'] === 'List-Unsubscribe=One-Click', 'no one-click unsubscribe');
  assert(f.calls.at(-1).init.headers['Idempotency-Key'] === 'k1' && db.t.email_events[0].kind === 'lead_d1', 'not logged or not idempotent');
  f = fakeFetch();
  r = await sendEmail({ env: { ...ENV, PHYSICAL_ADDRESS: '' }, db: fakeDb(), to: 'pat@pmb-test.io', msg: M.welcome({ plan: 'Repair Core' }, s), kind: 'onboarding', fetchImpl: f });
  assert(r.sent && !f.emails()[0].headers, 'transactional email blocked or carried unsubscribe headers');
});

await check('test addresses (example.com, .example, .test) are never sent to', async () => {
  const s = settings(ENV);
  for (const to of ['marcus@shinetime.example', 'a@example.com', 'b@sub.example.org', 'c@x.test']) {
    const f = fakeFetch();
    const r = await sendEmail({ env: ENV, db: fakeDb(), to, msg: M.welcome({ plan: 'Repair Core' }, s), kind: 'onboarding', fetchImpl: f });
    assert(r.skipped === 'test-address' && f.emails().length === 0, `${to}: ${JSON.stringify(r)}`);
  }
});

await check('unsubscribe links are signed and cannot be forged', async () => {
  const t = unsubscribeToken('Pat@PMB-test.io', 's1');
  assert(readUnsubscribeToken(t, 's1') === 'pat@pmb-test.io', 'round trip');
  assert(readUnsubscribeToken(t, 's2') === null && readUnsubscribeToken(t.replace(/^[^.]+/, Buffer.from('eve@example.com').toString('base64url')), 's1') === null, 'forgery accepted');
});

// ---------- Flows ----------

await check('lead follow-up: day 1, 3 and 7 emails, each with unsubscribe, business copy for businesses', async () => {
  const f = fakeFetch(); const db = fakeDb();
  const r = await leadFollowUp({ event: { id: 'ev1', data: { email: 'pat@pmb-test.io', first: '', subject: 'Acme Roofing', auditType: 'business', person_id: 'p1', submission_id: 'sub-1' } }, step }, { db, env: ENV, fetchImpl: f });
  const e = f.emails();
  assert(r.d1.sent && r.d3.sent && r.d7.sent && e.length === 3, JSON.stringify(r));
  assert(e[1].subject === 'What customers see before they call you' && e.every((x) => x.headers?.['List-Unsubscribe']), e.map((x) => x.subject).join(' | '));
});

await check('lead follow-up: staging test audits get no emails', async () => {
  const f = fakeFetch(); const db = fakeDb();
  const r = await leadFollowUp({ event: { id: 'ev1s', data: { email: 'pat@pmb-test.io', first: 'Pat', subject: 'Pat Doe', auditType: 'personal', person_id: 'p1', submission_id: 'sub-s', environment: 'staging' } }, step }, { db, env: ENV, fetchImpl: f });
  assert(r.skipped && f.emails().length === 0, JSON.stringify(r));
});

await check('purchase: logged for the morning report (no team email), welcome, then the Protect offer when the plan offers it', async () => {
  assert(PLANS, 'run npm run build first (dist/plans.json)');
  const f = fakeFetch(); const db = fakeDb({ people: [{ id: 'p1', email: 'pat@pmb-test.io', first_name: 'Pat' }], orders: [{ id: 'o1', amount_cents: 250000 }] });
  const r = await purchaseOnboarding({ event: { id: 'ev2', name: 'pmb/purchase.completed', data: { email: 'pat@pmb-test.io', person_id: 'p1', order_id: 'o1', plan_name: 'Repair Core', billing_reason: 'subscription_create', whop_payment_id: 'pay_1' } }, step }, { db, env: ENV, fetchImpl: f });
  const e = f.emails();
  assert(e.length === 2 && !e.some((x) => x.to[0] === 'team@pmb-test.io'), e.map((x) => x.subject).join(' | '));
  const logged = db.t.webhook_events.find((x) => x.type === 'purchase');
  assert(logged && logged.source === 'ops' && logged.payload.plan === 'Repair Core' && logged.payload.amount_cents === 250000, JSON.stringify(db.t.webhook_events));
  assert(e[0].subject.startsWith("You're in: Repair Core") && !e[0].headers, 'welcome wrong');
  assert(e[1].subject === 'Keep watch once the work is done' && /sandbox\.whop\.com\/checkout\/plan_vHH8ZzfbPaIlY/.test(e[1].html) && e[1].headers['List-Unsubscribe'], 'protect offer wrong');
  assert(r.protectOffer.sent, JSON.stringify(r));
});

await check('purchase: renewals send nothing; customers who already have Protect get no offer', async () => {
  let f = fakeFetch();
  const r1 = await purchaseOnboarding({ event: { id: 'ev3', data: { email: 'pat@pmb-test.io', plan_name: 'Repair Core', billing_reason: 'subscription_cycle' } }, step }, { db: fakeDb(), env: ENV, fetchImpl: f });
  assert(r1.renewal && f.emails().length === 0, 'renewal sent email');
  f = fakeFetch();
  const db = fakeDb({ people: [{ id: 'p1', email: 'pat@pmb-test.io' }], memberships: [{ id: 'm1', person_id: 'p1', plan_name: 'Protect Managed', status: 'active' }] });
  const r2 = await purchaseOnboarding({ event: { id: 'ev4', data: { email: 'pat@pmb-test.io', person_id: 'p1', plan_name: 'Build Pro', billing_reason: 'subscription_create' } }, step }, { db, env: ENV, fetchImpl: f });
  assert(r2.protectOffer === 'already has Protect' && f.emails().length === 1, JSON.stringify(r2));
  f = fakeFetch();
  const r3 = await purchaseOnboarding({ event: { id: 'ev5', data: { email: 'pat@pmb-test.io', plan_name: 'Protect Plus', billing_reason: 'subscription_create' } }, step }, { db: fakeDb(), env: ENV, fetchImpl: f });
  assert(r3.protectOffer === 'not offered', 'Protect buyer offered Protect');
});

await check('purchase: the Protect offer reads its checkout link when it is sent, and never emails a sandbox link from production', async () => {
  assert(PLANS, 'run npm run build first (dist/plans.json)');
  const f = fakeFetch(); const db = fakeDb({ people: [{ id: 'p1', email: 'pat@pmb-test.io', first_name: 'Pat' }], orders: [{ id: 'o1', amount_cents: 250000 }] });
  const r = await purchaseOnboarding({ event: { id: 'ev-sbx', name: 'pmb/purchase.completed', data: { email: 'pat@pmb-test.io', person_id: 'p1', order_id: 'o1', plan_name: 'Repair Core', billing_reason: 'subscription_create', whop_payment_id: 'pay_s' } }, step },
    { db, env: { ...ENV, VERCEL_ENV: 'production' }, fetchImpl: f });
  const e = f.emails();
  assert(r.protectOffer === 'no live checkout link when it was due' && e.length === 1 && !e.some((x) => /sandbox\.whop\.com/.test(x.html || '')), JSON.stringify(r) + ' ' + e.map((x) => x.subject).join(' | '));
});

await check('payment failed: card-update email with Whop recovery link, logged for the morning report', async () => {
  const f = fakeFetch(); const db = fakeDb();
  await paymentFailed({ event: { id: 'ev6', data: { email: 'pat@pmb-test.io', plan_name: 'Protect Managed', recovery_url: 'https://whop.com/recover/abc', whop_payment_id: 'pay_2' } }, step }, { db, env: ENV, fetchImpl: f });
  const e = f.emails();
  assert(e.length === 1 && e[0].html.includes('https://whop.com/recover/abc'), e.map((x) => x.subject).join(' | '));
  assert(db.t.webhook_events.some((x) => x.type === 'payment_failed' && x.payload.plan === 'Protect Managed'), 'not logged');
});

await check('refund, dispute and cancellation: logged with the order details for the morning report, no team email', async () => {
  const db = fakeDb({ orders: [{ whop_payment_id: 'pay_3', plan_name: 'Repair Plus', amount_cents: 375000, person_id: 'p1' }], people: [{ id: 'p1', email: 'pat@pmb-test.io' }] });
  const f = fakeFetch();
  await billingAlert({ event: { id: 'ev7', name: 'pmb/payment.refunded', data: { whop_payment_id: 'pay_3' } }, step }, { db, env: ENV, fetchImpl: f });
  await billingAlert({ event: { id: 'ev8', name: 'pmb/payment.disputed', data: { whop_payment_id: 'pay_3' } }, step }, { db, env: ENV, fetchImpl: f });
  assert(f.emails().length === 0, 'a billing event emailed the team');
  const types = db.t.webhook_events.map((x) => `${x.type}:${x.payload.plan}:${x.payload.amount_cents}:${x.payload.email}`).join(',');
  assert(types === 'refund:Repair Plus:375000:pat@pmb-test.io,dispute:Repair Plus:375000:pat@pmb-test.io', types);
});

console.log(failed ? `\n${failed} email/flow check(s) failed` : '\nAll email and flow checks passed');
process.exit(failed ? 1 : 0);
