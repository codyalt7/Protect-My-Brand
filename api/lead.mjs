// Vercel function: POST /api/lead. The site sends a copy of each accepted scan
// request here (public/js/scanner.js). See lib/flows/lead.mjs.

import { handleLead } from '../lib/flows/lead.mjs';
import { supabase } from '../lib/supabase-rest.mjs';
import { sendInngestEvent } from '../lib/whop-webhook.mjs';

export async function POST(request) {
  const raw = await request.text();
  if (raw.length > 20000) return Response.json({ error: 'too large' }, { status: 413 });
  let body;
  try { body = JSON.parse(raw); } catch { return Response.json({ error: 'invalid json' }, { status: 400 }); }
  try {
    const { status, body: out } = await handleLead({ body, db: supabase(), send: sendInngestEvent, origin: request.headers.get('origin') || '' });
    return Response.json(out, { status });
  } catch (e) {
    console.error('lead', e);
    return Response.json({ error: 'temporary failure' }, { status: 500 });
  }
}

export function GET() {
  return new Response('Method not allowed', { status: 405 });
}
