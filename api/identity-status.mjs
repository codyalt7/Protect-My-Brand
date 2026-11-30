// Vercel function: POST /api/identity-status. The scanner asks whether the person
// has answered "Which one is you?". Body { report_id }, signed like the hand-off.

import { handleIdentityStatus } from '../lib/flows/identity.mjs';
import { supabase } from '../lib/supabase-rest.mjs';

export async function POST(request) {
  const rawBody = await request.text();
  if (rawBody.length > 10_000) return Response.json({ error: 'too large' }, { status: 413 });
  const headers = Object.fromEntries(request.headers);
  try {
    const { status, body } = await handleIdentityStatus({ rawBody, headers, db: supabase() });
    return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('identity-status', e);
    return Response.json({ error: 'temporary failure' }, { status: 500 });
  }
}

export function GET() {
  return new Response('Method not allowed', { status: 405 });
}
