// Free "Google + AI visibility check" requests from /local (Cody, 3 Dec 2026).
// Each request is saved (webhook_events, source "lead", type "visibility_check",
// counted in the morning report) and emailed to the lead inbox, with the
// requester as Reply-To so the team can answer directly.

import { randomUUID } from 'node:crypto';
import { settings } from './settings.mjs';

const SITE_ORIGINS = /^https:\/\/(www\.)?protectmybrand\.com$|^https:\/\/protect-my-brand-v2[a-z0-9-]*\.vercel\.app$/;
const EMAIL = /^[^@\s]{1,64}@[^@\s]{1,190}\.[a-z]{2,}$/i;
const str = (v, max) => (typeof v === 'string' ? v.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max) : '');

/** The lead inbox: LEAD_INBOX, else the site's own address (pmb@protectmybrand.com). */
export const leadInbox = (env = process.env) => env.LEAD_INBOX || settings(env).replyTo || 'pmb@protectmybrand.com';

export function cleanRequest(body) {
  const out = {
    name: str(body?.name, 120),
    business: str(body?.business, 160),
    link: str(body?.link, 500),
    email: str(body?.email, 254).toLowerCase(),
    phone: str(body?.phone, 40),
  };
  if (out.link && !/^https?:\/\//i.test(out.link)) out.link = `https://${out.link}`;
  const problems = [];
  if (!out.name) problems.push('name');
  if (!out.business) problems.push('business');
  if (!out.link || !/^https?:\/\/[^\s.]+\.[^\s]{2,}/i.test(out.link)) problems.push('link');
  if (!EMAIL.test(out.email)) problems.push('email');
  if (out.phone && !/^[+()\d\s.-]{7,40}$/.test(out.phone)) problems.push('phone');
  return { request: out, problems };
}

export async function handleVisibilityCheck({ body, headers = {}, db, env = process.env, fetchImpl = fetch, now = Date.now() }) {
  const origin = String(headers.origin || '');
  if (origin && !SITE_ORIGINS.test(origin)) return { status: 403, body: { error: 'origin' } };
  // Bots: the hidden field is filled, or the form was sent within 2 seconds of loading.
  // They get the same answer as a person, and nothing is saved or sent.
  const started = Number(body?.started);
  if (str(body?.company, 200) || (Number.isFinite(started) && started > 0 && now - started < 2000)) return { status: 202, body: { ok: true } };
  const { request, problems } = cleanRequest(body);
  if (problems.length) return { status: 400, body: { error: 'invalid', fields: problems, message: 'Please check: ' + problems.join(', ') + '.' } };

  const id = `local-lead-${randomUUID()}`;
  await db.insertOnce('webhook_events', { id, source: 'lead', type: 'visibility_check', payload: { ...request, page: '/local' } });

  const s = settings(env);
  if (!env.RESEND_API_KEY) return { status: 202, body: { ok: true, emailed: false } };
  const lines = [
    'New free Google + AI visibility check request (protectmybrand.com/local).',
    '',
    `Name: ${request.name}`,
    `Business: ${request.business}`,
    `Website or Google listing: ${request.link}`,
    `Email: ${request.email}`,
    `Phone: ${request.phone || 'not given'}`,
    '',
    'Reply to this email to answer them directly.',
    'Offers: Get Found on Google + AI ($649 one-time), Review & Reputation Management ($299/mo).',
  ];
  const res = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': id },
    body: JSON.stringify({
      from: s.from, to: [leadInbox(env)], reply_to: request.email,
      subject: `Visibility check request: ${request.business}`,
      text: lines.join('\n') + '\n', tags: [{ name: 'kind', value: 'visibility_check' }],
    }),
  });
  if (!res.ok) {
    // Saved already; the morning report lists it even if the email failed.
    console.error('visibility-check email', res.status);
    return { status: 202, body: { ok: true, emailed: false } };
  }
  return { status: 202, body: { ok: true, emailed: true } };
}
