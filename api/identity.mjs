// Vercel function: /api/identity. GET ?t=<token> shows the person the "Which one is
// you?" page; POST (the page's form) saves their answer. The token is signed for one
// audit, so the link can't be changed to open someone else's question.

import { handleIdentityPage, handleIdentityAnswer } from '../lib/flows/identity.mjs';
import { supabase } from '../lib/supabase-rest.mjs';
import { sendInngestEvent } from '../lib/whop-webhook.mjs';

const headers = { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };
const oops = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><p style="font-family:sans-serif;padding:24px">Something went wrong. Please try again, or reply to our email and we\'ll help.</p>';

export async function GET(request) {
  try {
    const { status, html } = await handleIdentityPage({ token: new URL(request.url).searchParams.get('t') || '', db: supabase() });
    return new Response(html, { status, headers });
  } catch (e) {
    console.error('identity page', e);
    return new Response(oops, { status: 500, headers });
  }
}

export async function POST(request) {
  try {
    const text = await request.text();
    if (text.length > 20_000) return new Response(oops, { status: 413, headers });
    const { status, html } = await handleIdentityAnswer({ form: new URLSearchParams(text), db: supabase(), send: sendInngestEvent });
    return new Response(html, { status, headers });
  } catch (e) {
    console.error('identity answer', e);
    return new Response(oops, { status: 500, headers });
  }
}
