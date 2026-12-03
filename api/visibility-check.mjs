// Vercel function: POST /api/visibility-check. The free Google + AI visibility
// check form on /local. JSON from the page script, or a plain form post
// without JavaScript (redirected back to /local). See lib/flows/visibility-check.mjs.

import { handleVisibilityCheck } from '../lib/flows/visibility-check.mjs';
import { supabase } from '../lib/supabase-rest.mjs';

export async function POST(request) {
  const raw = await request.text();
  if (raw.length > 5000) return Response.json({ error: 'too large' }, { status: 413 });
  const isForm = /application\/x-www-form-urlencoded/i.test(request.headers.get('content-type') || '');
  let body = {};
  try { body = isForm ? Object.fromEntries(new URLSearchParams(raw)) : JSON.parse(raw || '{}'); } catch { return Response.json({ error: 'invalid' }, { status: 400 }); }
  try {
    const { status, body: out } = await handleVisibilityCheck({ body, headers: Object.fromEntries(request.headers), db: supabase() });
    if (isForm) return new Response(null, { status: 303, headers: { Location: status < 300 ? '/local?sent=1#check' : '/local?error=1#check' } });
    return Response.json(out, { status, headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('visibility-check', e?.message);
    if (isForm) return new Response(null, { status: 303, headers: { Location: '/local?error=1#check' } });
    return Response.json({ error: 'temporary failure', message: 'Something went wrong. Please email pmb@protectmybrand.com instead.' }, { status: 500 });
  }
}

export function GET() {
  return new Response('Method not allowed', { status: 405 });
}
