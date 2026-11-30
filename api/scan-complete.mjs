// Vercel function: POST /api/scan-complete. The scanner posts a finished report
// here (report-kit JSON), signed with SCAN_HANDOFF_SECRET. See lib/flows/scan-complete.mjs.

import { handleScanComplete } from '../lib/flows/scan-complete.mjs';
import { supabase } from '../lib/supabase-rest.mjs';
import { sendInngestEvent } from '../lib/whop-webhook.mjs';

export async function POST(request) {
  const rawBody = await request.text();
  if (rawBody.length > 4_000_000) return Response.json({ error: 'too large' }, { status: 413 });
  const headers = Object.fromEntries(request.headers);
  try {
    const { status, body } = await handleScanComplete({ rawBody, headers, db: supabase(), send: sendInngestEvent });
    return Response.json(body, { status });
  } catch (e) {
    console.error('scan-complete', e);
    return Response.json({ error: 'temporary failure' }, { status: 500 });
  }
}

export function GET() {
  return new Response('Method not allowed', { status: 405 });
}
