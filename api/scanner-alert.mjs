// Vercel function: POST /api/scanner-alert. The scanner's team alerts arrive here and are
// emailed to the team. Needs the shared SCANNER_ALERT_SECRET. See lib/flows/scanner-alert.mjs.

import { handleScannerAlert } from '../lib/flows/scanner-alert.mjs';
import { supabase } from '../lib/supabase-rest.mjs';

export async function POST(request) {
  const raw = await request.text();
  if (raw.length > 4000) return Response.json({ error: 'too large' }, { status: 413 });
  let body = {};
  try { body = JSON.parse(raw || '{}'); } catch { return Response.json({ error: 'invalid json' }, { status: 400 }); }
  try {
    let db = null;
    try { db = supabase(); } catch { db = null; }
    const { status, body: out } = await handleScannerAlert({ body, headers: Object.fromEntries(request.headers), db });
    return Response.json(out, { status, headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('scanner-alert', e);
    return Response.json({ error: 'temporary failure' }, { status: 500 });
  }
}

export function GET() {
  return new Response('Method not allowed', { status: 405 });
}
