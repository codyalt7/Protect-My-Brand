// Vercel function: POST /api/identity-pending. The thank-you page checks whether the
// scanner has asked "Which one is you?" for this audit, so the person can answer right
// there. Body { submission_id, scan_session_token }; the token proves this browser
// started the audit. Returns only the private answer link, never the question itself.

import { handleIdentityPending } from '../lib/flows/identity.mjs';
import { supabase } from '../lib/supabase-rest.mjs';

export async function POST(request) {
  const text = await request.text();
  if (text.length > 4_000) return Response.json({ error: 'too large' }, { status: 413 });
  let body;
  try { body = JSON.parse(text); } catch { return Response.json({ error: 'invalid json' }, { status: 400 }); }
  try {
    const { status, body: out } = await handleIdentityPending({ body, db: supabase() });
    return Response.json(out, { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  } catch (e) {
    console.error('identity-pending', e?.message);
    return Response.json({ error: 'temporary failure' }, { status: 500 });
  }
}

export function GET() {
  return new Response('Method not allowed', { status: 405 });
}
