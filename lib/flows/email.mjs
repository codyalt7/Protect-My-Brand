// Branded flow emails: render from content blocks, send through Resend, log in Supabase.
//
// A message is { subject, preheader, label, reason, blocks }. Blocks:
//   { h: 'Heading' }   { p: 'Text, **bold** allowed' }   { list: ['...', '...'] }
//   { button: { label, url } }   { link: { label, url } }   { small: 'Muted text' }
// Text is escaped; only **bold** is turned into markup. Links come only from
// button and link blocks, so copy can never inject HTML.

import Mustache from 'mustache';
import juice from 'juice';
import { settings } from './settings.mjs';
import { unsubscribeUrl } from './unsubscribe.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const plain = (s) => String(s ?? '').replace(/\*\*(.+?)\*\*/g, '$1');
const TEST_DOMAIN = /@(?:[^@]+\.)?(?:example\.(?:com|net|org)|[^@]+\.(?:example|test|invalid|localhost))$/;
const safeUrl = (u) => (/^(https:\/\/|mailto:)/.test(String(u)) ? String(u) : '#');

const LAYOUT = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting"><title>{{subject}}</title>
<style>
body { margin: 0; padding: 0; background: #f7f9fc; }
table { border-collapse: collapse; }
img { border: 0; display: block; }
a { color: #0868e8; }
.wrap { width: 100%; background: #f7f9fc; }
.card { width: 600px; max-width: 600px; background: #ffffff; border: 1px solid #e3eaf2; border-radius: 14px; }
.font { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #1b2a3d; }
.hcell { padding: 22px 32px 18px; border-bottom: 1px solid #e3eaf2; }
.bcell { padding: 26px 32px 28px; }
.label { font-size: 11px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; color: #475569; white-space: nowrap; }
.h1 { font-size: 22px; line-height: 28px; font-weight: 700; color: #071b31; margin: 0 0 12px; }
.p { font-size: 15px; line-height: 23px; color: #1b2a3d; margin: 0 0 14px; }
.li { font-size: 15px; line-height: 23px; color: #1b2a3d; margin: 0 0 6px; }
.small { font-size: 12px; line-height: 18px; color: #5b6b80; margin: 0 0 10px; }
.btn { display: inline-block; padding: 13px 22px; border-radius: 10px; background: #0868e8; color: #ffffff !important; font-size: 15px; font-weight: 700; text-decoration: none; }
.fcell { padding: 20px 32px 26px; border-top: 1px solid #e3eaf2; }
@media (max-width: 620px) {
  .card { width: 100% !important; border-radius: 0 !important; }
  .hlabel { display: none !important; }
  .hcell, .bcell, .fcell { padding-left: 20px !important; padding-right: 20px !important; }
}
</style></head>
<body>
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">{{preheader}}</div>
<table role="presentation" class="wrap" width="100%"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="card font" width="600">
  <tr><td class="hcell"><table role="presentation" width="100%"><tr>
    <td><img src="{{{logo}}}" width="165" height="28" alt="ProtectMyBrand" style="width:165px;height:28px"></td>
    <td align="right" class="label hlabel">{{label}}</td>
  </tr></table></td></tr>
  <tr><td class="bcell">{{{body}}}</td></tr>
  <tr><td class="fcell">
    <p class="small">{{reason}}</p>
    <p class="small">{{company}}{{#address}} · {{address}}{{/address}} · <a href="mailto:{{{email}}}">{{email}}</a> · <a href="{{{privacy}}}">Privacy</a>{{#unsubscribe}} · <a href="{{{unsubscribe}}}">Unsubscribe</a>{{/unsubscribe}}</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

function blocksHtml(blocks) {
  return blocks.map((b) => {
    if (b.h) return `<p class="h1">${rich(b.h)}</p>`;
    if (b.p) return `<p class="p">${rich(b.p)}</p>`;
    if (b.small) return `<p class="small">${rich(b.small)}</p>`;
    if (b.list) return `<table role="presentation" style="margin:0 0 14px">${b.list.map((i) => `<tr><td class="li" valign="top" style="padding-right:8px">•</td><td class="li">${rich(i)}</td></tr>`).join('')}</table>`;
    if (b.button) return `<p style="margin:6px 0 18px"><a class="btn" href="${esc(safeUrl(b.button.url))}">${esc(b.button.label)}</a></p>`;
    if (b.link) return `<p class="p"><a href="${esc(safeUrl(b.link.url))}">${esc(b.link.label)}</a></p>`;
    return '';
  }).join('\n');
}

function blocksText(blocks) {
  return blocks.map((b) => {
    if (b.h) return plain(b.h);
    if (b.p) return plain(b.p);
    if (b.small) return plain(b.small);
    if (b.list) return b.list.map((i) => `- ${plain(i)}`).join('\n');
    if (b.button) return `${b.button.label}:\n${b.button.url}`;
    if (b.link) return `${b.link.label}: ${b.link.url}`;
    return '';
  }).filter(Boolean).join('\n\n');
}

/** Render a message to { subject, html, text }. */
export function renderEmail(msg, s, { unsubscribe = null } = {}) {
  // URLs below come from our own config or are generated here, so they go in unescaped
  // (triple braces); everything else, including the body text, is escaped.
  const view = {
    subject: msg.subject, preheader: msg.preheader ?? '', label: msg.label ?? '', reason: msg.reason ?? '',
    logo: s.logo, company: s.brand.company, address: s.physicalAddress, email: s.brand.email,
    privacy: s.brand.privacy_url, unsubscribe, body: blocksHtml(msg.blocks),
  };
  const html = juice(Mustache.render(LAYOUT, view), { removeStyleTags: false, preserveMediaQueries: true });
  const footer = [msg.reason, [s.brand.company, s.physicalAddress, s.brand.email, s.brand.privacy_url].filter(Boolean).join(' · '), unsubscribe ? `Unsubscribe: ${unsubscribe}` : ''].filter(Boolean).join('\n');
  const text = `${blocksText(msg.blocks)}\n\n--\n${footer}\n`;
  return { subject: msg.subject, html, text };
}

/**
 * Send one email. Marketing email needs a mailing address in the footer
 * (CAN-SPAM) and is never sent to someone who unsubscribed.
 * @returns {Promise<{ sent?: true, id?: string, skipped?: string }>}
 */
export async function sendEmail({ env = process.env, db, to, msg, kind, personId = null, auditId = null, marketing = false, idempotencyKey, fetchImpl = fetch }) {
  const s = settings(env);
  const addr = String(to || '').trim().toLowerCase();
  if (!addr) return { skipped: 'no-recipient' };
  // Reserved test domains (Whop's sample events use them) would only bounce and hurt the sender's reputation.
  if (TEST_DOMAIN.test(addr)) return { skipped: 'test-address' };
  if (marketing) {
    if (!s.physicalAddress) return { skipped: 'no-mailing-address' };
    const person = db ? await db.selectOne('people', { email: addr }, 'id,unsubscribed_at') : null;
    if (person?.unsubscribed_at) return { skipped: 'unsubscribed' };
  }
  if (!env.RESEND_API_KEY) return { skipped: 'no-resend-key' };
  const unsub = marketing && env.UNSUBSCRIBE_SECRET ? unsubscribeUrl(s.site, addr, env.UNSUBSCRIBE_SECRET) : null;
  const { subject, html, text } = renderEmail(msg, s, { unsubscribe: unsub });
  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json',
      ...(idempotencyKey ? { 'Idempotency-Key': String(idempotencyKey).slice(0, 256) } : {}),
    },
    body: JSON.stringify({
      from: s.from, to: [addr], reply_to: s.replyTo, subject, html, text,
      tags: [{ name: 'kind', value: kind }],
      ...(unsub ? { headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } } : {}),
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Resend ${kind} -> ${res.status}: ${JSON.stringify(body).slice(0, 200)}`);
  if (db) await db.insertOnce('email_events', { person_id: personId, audit_id: auditId, resend_message_id: body.id ?? null, kind, status: 'sent' });
  return { sent: true, id: body.id };
}

/** Send an already-rendered email (the report email from the report kit). Transactional. */
export async function sendRendered({ env = process.env, db, to, subject, html, text, kind, personId = null, auditId = null, idempotencyKey, fetchImpl = fetch }) {
  const s = settings(env);
  const addr = String(to || '').trim().toLowerCase();
  if (!addr) return { skipped: 'no-recipient' };
  if (TEST_DOMAIN.test(addr)) return { skipped: 'test-address' };
  if (!env.RESEND_API_KEY) return { skipped: 'no-resend-key' };
  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', ...(idempotencyKey ? { 'Idempotency-Key': String(idempotencyKey).slice(0, 256) } : {}) },
    body: JSON.stringify({ from: s.from, to: [addr], reply_to: s.replyTo, subject, html, text, tags: [{ name: 'kind', value: kind }] }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Resend ${kind} -> ${res.status}: ${JSON.stringify(body).slice(0, 200)}`);
  if (db) await db.insertOnce('email_events', { person_id: personId, audit_id: auditId, resend_message_id: body.id ?? null, kind, status: 'sent' });
  return { sent: true, id: body.id };
}

/** Internal alert to the team (ALERT_EMAIL). Skipped when no address is set. */
export async function sendAlert({ env = process.env, subject, lines, fetchImpl = fetch, idempotencyKey }) {
  const s = settings(env);
  if (!s.alertTo.length || !env.RESEND_API_KEY) return { skipped: s.alertTo.length ? 'no-resend-key' : 'no-alert-address' };
  const text = `${lines.filter(Boolean).join('\n')}\n`;
  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', ...(idempotencyKey ? { 'Idempotency-Key': String(idempotencyKey).slice(0, 256) } : {}) },
    body: JSON.stringify({ from: s.from, to: s.alertTo, subject: `[PMB] ${subject}`, text, tags: [{ name: 'kind', value: 'alert' }] }),
  });
  if (!res.ok) throw new Error(`Resend alert -> ${res.status}`);
  return { sent: true };
}
