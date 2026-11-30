// Vercel function: /api/unsubscribe?t=<token>.
// GET shows a confirm button (so link scanners in mail filters can't unsubscribe
// people by opening the link). POST unsubscribes: the button, or the one-click
// List-Unsubscribe-Post request from Gmail and Yahoo (RFC 8058).

import { readUnsubscribeToken } from '../lib/flows/unsubscribe.mjs';
import { supabase } from '../lib/supabase-rest.mjs';
import { sendInngestEvent } from '../lib/whop-webhook.mjs';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mask = (email) => email.replace(/^(.)[^@]*(@.*)$/, '$1•••$2');

function page(title, body, status = 200) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} | Protect My Brand</title>
<style>body{margin:0;background:#f7f9fc;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#1b2a3d}main{max-width:480px;margin:64px auto;padding:32px;background:#fff;border:1px solid #e3eaf2;border-radius:14px}h1{font-size:22px;color:#071b31;margin:0 0 12px}p{font-size:15px;line-height:23px}button{padding:12px 20px;border:0;border-radius:10px;background:#0868e8;color:#fff;font-size:15px;font-weight:700;cursor:pointer}a{color:#0868e8}</style></head>
<body><main>${body}</main></body></html>`;
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' } });
}

export function GET(request) {
  const t = new URL(request.url).searchParams.get('t') || '';
  const email = readUnsubscribeToken(t, process.env.UNSUBSCRIBE_SECRET);
  if (!email) return page('Link not valid', '<h1>This link isn\'t valid.</h1><p>Reply to any of our emails and we\'ll take you off the list by hand.</p>', 400);
  return page('Unsubscribe', `<h1>Unsubscribe ${esc(mask(email))}?</h1><p>You'll stop getting follow-up and offer emails from Protect My Brand. Receipts and messages about a plan you bought still come through.</p>
<form method="post" action="/api/unsubscribe?t=${encodeURIComponent(t)}"><button type="submit">Unsubscribe</button></form>`);
}

export async function POST(request) {
  const t = new URL(request.url).searchParams.get('t') || '';
  const email = readUnsubscribeToken(t, process.env.UNSUBSCRIBE_SECRET);
  if (!email) return page('Link not valid', '<h1>This link isn\'t valid.</h1>', 400);
  try {
    const db = supabase();
    await db.upsert('people', { email, unsubscribed_at: new Date().toISOString(), marketing_opt_in: false }, 'email');
    await sendInngestEvent('pmb/person.unsubscribed', { email }, process.env, `unsub-${email}-${new Date().toISOString().slice(0, 10)}`);
  } catch (e) {
    console.error('unsubscribe', e);
    return page('Try again', '<h1>Something went wrong.</h1><p>Please try again, or reply to any of our emails and we\'ll take you off the list.</p>', 500);
  }
  return page('Unsubscribed', `<h1>You're unsubscribed.</h1><p>${esc(mask(email))} won't get follow-up or offer emails from us again.</p><p><a href="https://www.protectmybrand.com">protectmybrand.com</a></p>`);
}
