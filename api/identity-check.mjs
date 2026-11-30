// Vercel function: POST /api/identity-check. The scanner asks "Which one is you?"
// when it can't tell which same-name person asked for the audit. Signed like the
// report hand-off (SCAN_HANDOFF_SECRET; SCAN_CHECK_SECRET = dry run, add ?render=1
// to get the page back). See lib/flows/identity.mjs.

import { handleIdentityCheck } from '../lib/flows/identity.mjs';
import { supabase } from '../lib/supabase-rest.mjs';
import { sendInngestEvent } from '../lib/whop-webhook.mjs';

export async function POST(request) {
  const rawBody = await request.text();
  if (rawBody.length > 200_000) return Response.json({ error: 'too large' }, { status: 413 });
  const headers = Object.fromEntries(request.headers);
  const render = new URL(request.url).searchParams.get('render') === '1';
  try {
    const { status, body } = await handleIdentityCheck({ rawBody, headers, db: supabase(), send: sendInngestEvent, render });
    return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('identity-check', e);
    return Response.json({ error: 'temporary failure' }, { status: 500 });
  }
}

export function GET() {
  return new Response('Method not allowed', { status: 405 });
}
