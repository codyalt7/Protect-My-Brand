// "Which one is you?": when the scanner finds several people with the same name and
// can't tell which one asked for the audit, it pauses the scan and asks the person.
//
//   POST /api/identity-check   scanner -> site. Signed like the report hand-off.
//                              Saves the question, emails the person a private link.
//                              Signed with SCAN_CHECK_SECRET it is a dry run: it checks
//                              and renders, saves and sends nothing.
//   GET  /api/identity?t=...   the private page: the candidates, "This is me" / "Not me".
//   POST /api/identity         the person's answer. Saved, then pmb/identity.answered.
//   POST /api/identity-status  scanner -> site, signed: { report_id } -> the answer.
//                              The scanner checks every 15 seconds and sends the report
//                              anyway after 2 minutes without an answer (3.5 minutes
//                              after the form at the latest), inside 5 minutes.
//   POST /api/identity-pending the thank-you page -> site: { submission_id,
//                              scan_session_token } -> the private answer link once the
//                              question exists, so people answer while they wait
//                              instead of finding the email later.
//
// Records live in Supabase storage (bucket "reports", identity/<key>.json), keyed by a
// hash of the report_id, so no database migration is needed.

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { verifyHandoff, linkSecret } from './report.mjs';
import { settings } from './settings.mjs';
import * as M from './messages.mjs';
import { sendEmail, sendAlert } from './email.mjs';
import { ga4Event } from './ga4.mjs';
import { loadScanSession } from './scanner-watch.mjs';

const BUCKET = 'reports';
const hmac = (secret, s) => createHmac('sha256', secret).update(s).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

export const identityKey = (reportId) => createHash('sha256').update(String(reportId)).digest('hex').slice(0, 32);
const pathFor = (key) => `identity/${key}.json`;
export const identityToken = (key, secret) => `${key}.${hmac(secret, `identity:${key}`).slice(0, 32)}`;
export function readIdentityToken(token, secret) {
  if (!secret || typeof token !== 'string') return null;
  const [key, sig] = token.split('.', 2);
  return /^[0-9a-f]{32}$/.test(key ?? '') && same(hmac(secret, `identity:${key}`).slice(0, 32), sig ?? '') ? key : null;
}
export const identityUrl = (env, reportId) => `${settings(env).site}/api/identity?t=${identityToken(identityKey(reportId), linkSecret(env))}`;

async function load(db, key) {
  const raw = await db.getObject(BUCKET, pathFor(key));
  return raw ? JSON.parse(raw) : null;
}
const save = (db, rec) => db.putObject(BUCKET, pathFor(rec.key), JSON.stringify(rec), 'application/json');

// ---------- Validation ----------

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HTTPS = /^https:\/\/[^\s]+$/i;
const str = (v, max, min = 1) => typeof v === 'string' && v.trim().length >= min && v.trim().length <= max;

export function validateIdentityRequest(b) {
  const errors = [];
  if (!str(b?.report_id, 100, 4)) errors.push('report_id: required, 4-100 characters (the site submission_id)');
  if (!EMAIL.test(String(b?.recipient?.email ?? ''))) errors.push('recipient.email: a valid email is required');
  if (b?.recipient?.first_name != null && !str(b.recipient.first_name, 60)) errors.push('recipient.first_name: up to 60 characters');
  if (!str(b?.subject?.name, 120)) errors.push('subject.name: required, up to 120 characters');
  if (b?.subject?.location != null && !str(b.subject.location, 120)) errors.push('subject.location: up to 120 characters');
  if (b?.question != null && !str(b.question, 200)) errors.push('question: up to 200 characters');
  const c = b?.candidates;
  if (!Array.isArray(c) || c.length < 2 || c.length > 8) errors.push('candidates: 2 to 8 results, each a different person (or the person you think is them)');
  else {
    const ids = new Set();
    c.forEach((x, i) => {
      const at = `candidates[${i}]`;
      if (!str(x?.id, 40) || !/^[A-Za-z0-9_-]+$/.test(x.id)) errors.push(`${at}.id: required, letters, digits, _ or -`);
      else if (ids.has(x.id)) errors.push(`${at}.id: duplicate "${x.id}"`);
      else ids.add(x.id);
      if (!str(x?.title, 200)) errors.push(`${at}.title: required, up to 200 characters`);
      if (!HTTPS.test(String(x?.url ?? '')) || String(x.url).length > 500) errors.push(`${at}.url: an https link is required`);
      if (x?.publisher != null && !str(x.publisher, 80)) errors.push(`${at}.publisher: up to 80 characters`);
      if (x?.snippet != null && !str(x.snippet, 320)) errors.push(`${at}.snippet: up to 320 characters`);
      if (x?.location != null && !str(x.location, 80)) errors.push(`${at}.location: up to 80 characters`);
    });
  }
  return errors;
}

// ---------- Scanner -> site ----------

function whichSecret(rawBody, headers, env) {
  if (verifyHandoff(rawBody, headers, env.SCAN_HANDOFF_SECRET)) return 'live';
  if (env.SCAN_CHECK_SECRET && verifyHandoff(rawBody, headers, env.SCAN_CHECK_SECRET)) return 'test';
  return null;
}

export async function handleIdentityCheck({ rawBody, headers, env = process.env, db, send, render = false }) {
  const mode = whichSecret(rawBody, headers, env);
  if (!mode) return { status: 401, body: { error: 'invalid signature' } };
  let b;
  try { b = JSON.parse(rawBody); } catch { return { status: 400, body: { error: 'invalid json' } }; }
  const errors = validateIdentityRequest(b);
  if (errors.length) return { status: 422, body: { error: 'request not valid', errors, dry_run: mode === 'test' || undefined } };

  const key = identityKey(b.report_id);
  const rec = {
    key, report_id: b.report_id.trim(), email: b.recipient.email.trim().toLowerCase(), first: (b.recipient.first_name ?? '').trim(),
    subject: b.subject.name.trim(), location: (b.subject.location ?? '').trim(), question: (b.question ?? '').trim(),
    candidates: b.candidates.map((x) => ({ id: x.id, title: x.title.trim(), url: x.url.trim(), publisher: (x.publisher ?? '').trim(), snippet: (x.snippet ?? '').trim(), location: (x.location ?? '').trim() })),
    status: 'pending', created_at: new Date().toISOString(),
  };
  const url = identityUrl(env, rec.report_id);
  const msg = M.identityCheck({ first: rec.first, subject: rec.subject, url }, settings(env));

  if (mode === 'test') {
    const body = { ok: true, dry_run: true, note: 'Nothing was saved or sent. A real request uses the live secret.', email_subject: msg.subject, candidates: rec.candidates.length };
    if (render) body.files = { 'identity.html': renderIdentityPage(rec, { token: 'DRY-RUN-PREVIEW' }) };
    return { status: 200, body };
  }

  const existing = await load(db, key);
  if (existing) return { status: 200, body: { ok: true, duplicate: true, status: existing.status, ...(existing.answer ? { answer: existing.answer } : {}) } };
  await save(db, rec);
  await send('pmb/identity.requested', { key, report_id: rec.report_id, email: rec.email, first: rec.first, subject: rec.subject, url }, env, `identity-${key}`);
  return { status: 202, body: { ok: true, status: 'pending' } };
}

export async function handleIdentityStatus({ rawBody, headers, env = process.env, db }) {
  const mode = whichSecret(rawBody, headers, env);
  if (!mode) return { status: 401, body: { error: 'invalid signature' } };
  let b;
  try { b = JSON.parse(rawBody); } catch { return { status: 400, body: { error: 'invalid json' } }; }
  if (!str(b?.report_id, 100, 4)) return { status: 400, body: { error: 'report_id required' } };
  if (mode === 'test') return { status: 200, body: { dry_run: true, status: 'not_found' } };
  const rec = await load(db, identityKey(b.report_id));
  if (!rec) return { status: 404, body: { status: 'not_found' } };
  return { status: 200, body: { status: rec.status, created_at: rec.created_at, ...(rec.answer ? { answer: rec.answer, answered_at: rec.answered_at } : {}) } };
}

// ---------- The person's page ----------

/**
 * The thank-you page asks whether its audit has a "Which one is you?" question. The
 * browser proves it started the audit with the scan session token the scanner gave it,
 * which /api/lead saved with the audit; only then does it get the private answer link.
 * Nothing about the question (names, results) is returned, only the link.
 */
export async function handleIdentityPending({ body, env = process.env, db }) {
  const sid = typeof body?.submission_id === 'string' ? body.submission_id.trim() : '';
  const token = typeof body?.scan_session_token === 'string' ? body.scan_session_token : '';
  if (!str(sid, 100, 4) || !token || token.length > 2000) return { status: 400, body: { error: 'submission_id and scan_session_token required' } };
  const session = await loadScanSession(db, sid);
  if (!session || !same(session.token, token)) return { status: 404, body: { status: 'not_found' } };
  const rec = await load(db, identityKey(sid));
  if (!rec) return { status: 200, body: { status: 'none' } };
  if (rec.status === 'answered') return { status: 200, body: { status: 'answered' } };
  return { status: 200, body: { status: 'asked', url: identityUrl(env, sid) } };
}

export async function handleIdentityPage({ token, env = process.env, db }) {
  const key = readIdentityToken(token, linkSecret(env));
  if (!key) return { status: 404, html: messagePage('This link isn’t valid', 'Reply to the email we sent you and we’ll help.', env) };
  const rec = await load(db, key);
  if (!rec) return { status: 404, html: messagePage('We couldn’t find this question', 'Reply to the email we sent you and we’ll help.', env) };
  if (rec.status === 'answered') return { status: 200, html: messagePage('Thanks, we have your answer', 'Your audit continues with the right person. Your private report will come to this email address.', env) };
  return { status: 200, html: renderIdentityPage(rec, { token, env }) };
}

export async function handleIdentityAnswer({ form, env = process.env, db, send }) {
  const token = String(form.get('t') || '');
  const key = readIdentityToken(token, linkSecret(env));
  if (!key) return { status: 404, html: messagePage('This link isn’t valid', 'Reply to the email we sent you and we’ll help.', env) };
  const rec = await load(db, key);
  if (!rec) return { status: 404, html: messagePage('We couldn’t find this question', 'Reply to the email we sent you and we’ll help.', env) };
  if (rec.status === 'answered') return { status: 200, html: messagePage('Thanks, we have your answer', 'Your audit continues with the right person.', env) };

  const mine = []; const notMine = [];
  for (const c of rec.candidates) {
    const v = form.get(`c_${c.id}`);
    if (v === 'me') mine.push(c.id); else if (v === 'not') notMine.push(c.id);
  }
  const none = form.get('none') === 'on';
  const detail = String(form.get('detail') || '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').trim().slice(0, 500);
  if (!mine.length && !none && !detail) {
    return { status: 422, html: renderIdentityPage(rec, { token, env, error: 'Choose “This is me” on at least one result, tick “None of these are me”, or tell us something that helps us find you.', values: { mine, notMine, detail } }) };
  }
  if (none && mine.length) {
    return { status: 422, html: renderIdentityPage(rec, { token, env, error: 'You marked a result as you and also ticked “None of these are me”. Please choose one.', values: { mine, notMine, detail } }) };
  }
  const answer = { mine, not_mine: notMine, none, detail };
  const answeredAt = new Date().toISOString();
  await save(db, { ...rec, status: 'answered', answer, answered_at: answeredAt });
  await send('pmb/identity.answered', { key, report_id: rec.report_id, email: rec.email, answer, answered_at: answeredAt }, env, `identity-answered-${key}`);
  return { status: 200, html: messagePage('Thanks, that’s all we need', 'Your audit continues with the right person. Your private report will come to this email address in a few minutes.', env) };
}

// ---------- HTML ----------

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const crumbOf = (u) => { try { const x = new URL(u); return [x.hostname.replace(/^www\./, ''), ...x.pathname.split('/').filter(Boolean).slice(0, 2)].join(' › '); } catch { return ''; } };
const TINTS = ['#1a73e8', '#188038', '#c5221f', '#e37400', '#8430ce', '#12858d', '#5f6368'];
const tintOf = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return TINTS[h % TINTS.length]; };

function shell(title, body, env = process.env) {
  const site = settings(env).site;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${esc(title)} · ProtectMyBrand</title>
<style>
@font-face{font-family:Inter;src:url(${site}/fonts/inter-latin-var.woff2) format('woff2');font-weight:100 900;font-display:swap}
:root{--navy:#071b31;--ink:#07111d;--ink2:#1b2a3d;--slate:#475569;--line:#e3eaf2;--line2:#cfdbe8;--paper2:#f7f9fc;--blue:#0868e8;--blue-soft:#ebf3fe;--blue-line:#c6dbfb;--ok:#17714a;--ok-soft:#eaf6ef;--err:#b42318;--err-soft:#fdf0ee}
*{box-sizing:border-box}body{margin:0;background:var(--paper2);color:var(--ink);font:16px/1.55 Inter,ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;-webkit-font-smoothing:antialiased}
.wrap{max-width:680px;margin:0 auto;padding:28px 16px 56px}
.brand{display:block;margin-bottom:22px}.brand img{height:30px;width:auto}
.card{background:#fff;border:1px solid var(--line);border-radius:18px;padding:24px 20px;box-shadow:0 18px 48px -30px rgba(7,27,49,.25)}
h1{margin:0;font-size:28px;line-height:1.15;letter-spacing:-.02em;color:var(--navy)}
.lede{margin:10px 0 0;color:var(--slate)}
.err{margin:18px 0 0;padding:12px 14px;border-radius:12px;background:var(--err-soft);border:1px solid #f5c9c3;color:var(--err);font-size:15px}
ol{list-style:none;margin:20px 0 0;padding:0;display:grid;gap:12px}
.res{border:1px solid var(--line);border-radius:14px;padding:14px 14px 12px;font-family:Arial,Helvetica,sans-serif}
.site{display:flex;align-items:center;gap:8px;min-width:0}.site i{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:#fff;font-style:normal;font-weight:700;font-size:12px}
.site span{display:flex;flex-direction:column;min-width:0;line-height:1.25}.site b{font-weight:400;font-size:13px;color:#202124;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.site small{font-size:12px;color:#4d5156;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ttl{display:block;margin-top:6px;font-size:17px;line-height:1.3;color:#1a0dab;text-decoration:none}.ttl:hover{text-decoration:underline}
.snip{margin:4px 0 0;font-size:14px;line-height:1.45;color:#4d5156}.loc{color:#70757a}
.pick{display:flex;gap:8px;margin-top:12px;font-family:Inter,ui-sans-serif,system-ui,sans-serif}
.pick label{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 12px;border:1px solid var(--line2);border-radius:999px;font-size:15px;font-weight:600;color:var(--ink2);cursor:pointer}
.pick input{position:absolute;opacity:0;width:1px;height:1px}
.pick input:focus-visible+span{outline:2px solid var(--blue);outline-offset:3px;border-radius:4px}
.pick label:has(input[value=me]:checked){background:var(--ok-soft);border-color:#b9dcc8;color:var(--ok)}
.pick label:has(input[value=not]:checked){background:var(--paper2);border-color:var(--line2);color:var(--slate)}
.none{display:flex;gap:10px;align-items:flex-start;margin:18px 0 0;font-size:15px;color:var(--ink2)}.none input{width:20px;height:20px;margin-top:2px;flex:none}
label.f{display:block;margin:18px 0 6px;font-weight:600;font-size:15px}
textarea{width:100%;min-height:84px;padding:12px 14px;border:1px solid var(--line2);border-radius:12px;font:inherit;font-size:16px;resize:vertical}
textarea:focus{outline:2px solid var(--blue);outline-offset:1px;border-color:var(--blue)}
button{margin-top:20px;width:100%;min-height:50px;border:0;border-radius:12px;background:var(--blue);color:#fff;font:inherit;font-weight:650;font-size:17px;cursor:pointer}button:hover{background:#0757c4}
.note{margin:16px 2px 0;font-size:13.5px;color:var(--slate)}
</style></head><body><div class="wrap"><a class="brand" href="${site}/"><img src="${site}/brand/pmb-logo-horizontal.svg" alt="ProtectMyBrand"></a>${body}</div></body></html>`;
}

function messagePage(title, text, env) {
  return shell(title, `<div class="card"><h1>${esc(title)}</h1><p class="lede">${esc(text)}</p></div>`, env);
}

export function renderIdentityPage(rec, { token, env = process.env, error = '', values = {} } = {}) {
  const first = rec.subject.split(/\s+/)[0];
  const items = rec.candidates.map((c) => {
    const site = c.publisher || hostOf(c.url) || 'Result';
    const letter = (site.match(/[A-Za-z0-9]/) || ['•'])[0].toUpperCase();
    const isMe = values.mine?.includes(c.id); const isNot = values.notMine?.includes(c.id);
    return `<li class="res">
<div class="site"><i style="background:${tintOf(site)}" aria-hidden="true">${esc(letter)}</i><span><b>${esc(site)}</b><small>${esc(crumbOf(c.url))}</small></span></div>
<a class="ttl" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(c.title)}</a>
${c.snippet || c.location ? `<p class="snip">${c.location ? `<span class="loc">${esc(c.location)} — </span>` : ''}${esc(c.snippet)}</p>` : ''}
<div class="pick" role="radiogroup" aria-label="Is this you?">
<label><input type="radio" name="c_${esc(c.id)}" value="me"${isMe ? ' checked' : ''}><span>This is me</span></label>
<label><input type="radio" name="c_${esc(c.id)}" value="not"${isNot ? ' checked' : ''}><span>Not me</span></label>
</div></li>`;
  }).join('\n');
  const body = `<div class="card">
<h1>Which ${esc(rec.subject)} are you?</h1>
<p class="lede">${esc(rec.question || `We found more than one person named ${rec.subject}${rec.location ? ` around ${rec.location}` : ''}. Mark the results that are you, so your audit covers you and not someone else.`)}</p>
${error ? `<p class="err" role="alert">${esc(error)}</p>` : ''}
<form method="post" action="/api/identity">
<input type="hidden" name="t" value="${esc(token)}">
<ol>${items}</ol>
<label class="none"><input type="checkbox" name="none"><span>None of these are me</span></label>
<label class="f" for="detail">Anything that helps us find you? <span style="font-weight:400;color:var(--slate)">(optional)</span></label>
<textarea id="detail" name="detail" maxlength="500" placeholder="Where you work, a profile link, a past city">${esc(values.detail || '')}</textarea>
<button type="submit">Send my answer</button>
</form>
<p class="note">These are public search results. We use your answer only for your audit, ${esc(first)}, and the report goes only to your email.</p>
</div>`;
  return shell(`Which ${rec.subject} are you?`, body, env);
}

// ---------- Flows (Inngest handlers; see functions.mjs) ----------

// Sends the question once. The scanner waits up to 2 minutes for an answer and
// then sends the report anyway, so there is no reminder and nobody to chase.
export async function identityFlow({ event, step }, deps) {
  const d = event.data;
  const s = settings(deps.env);
  const view = { first: d.first, subject: d.subject, url: d.url };
  const sent = await step.run('send-question', () => sendEmail({ env: deps.env, db: deps.db, fetchImpl: deps.fetchImpl, to: d.email, msg: M.identityCheck(view, s),
    kind: 'identity', idempotencyKey: `identity-${d.key}` }));
  return { sent };
}

export async function identityAnswered({ event, step }, deps) {
  const d = event.data;
  const out = {};
  // Optional push to the scanner. It can also ask with POST /api/identity-status.
  const callback = deps.env.SCANNER_IDENTITY_CALLBACK_URL;
  if (callback && deps.env.SCAN_HANDOFF_SECRET) {
    out.callback = await step.run('tell-scanner', async () => {
      const rawBody = JSON.stringify({ report_id: d.report_id, status: 'answered', answer: d.answer, answered_at: d.answered_at });
      const ts = Math.floor(Date.now() / 1000);
      const res = await deps.fetchImpl(callback, { method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json', 'x-pmb-timestamp': String(ts),
        'x-pmb-signature': `sha256=${createHmac('sha256', deps.env.SCAN_HANDOFF_SECRET).update(`${ts}.${rawBody}`).digest('hex')}` }, body: rawBody });
      if (!res.ok) throw new Error(`scanner callback -> ${res.status}`);
      return { status: res.status };
    });
  }
  out.ga4 = await step.run('ga4-identity-answered', () => ga4Event({ env: deps.env, fetchImpl: deps.fetchImpl, db: deps.db, submissionId: d.report_id,
    name: 'pmb_identity_answered', params: { none_of_these: d.answer?.none ? 'yes' : 'no' } }));
  // "None of these" needs no person: the scanner sends the report with page one
  // marked as other people, which is itself the finding.
  return out;
}
