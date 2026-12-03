// Vercel function: POST /api/exp. One visit to a price test page, for the
// morning report's running result (lib/experiments.mjs). Stores only the test,
// the version and the page path: no identifier, no IP.

import { handleExperimentView } from '../lib/flows/experiments.mjs';
import { supabase } from '../lib/supabase-rest.mjs';

export async function POST(request) {
  const raw = await request.text();
  if (raw.length > 500) return Response.json({ error: 'too large' }, { status: 413 });
  let body = {};
  try { body = JSON.parse(raw || '{}'); } catch { return Response.json({ error: 'invalid json' }, { status: 400 }); }
  try {
    const { status, body: out } = await handleExperimentView({ body, headers: Object.fromEntries(request.headers), db: supabase() });
    return Response.json(out, { status, headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('exp', e?.message);
    return Response.json({ error: 'temporary failure' }, { status: 500 });
  }
}

export function GET() {
  return new Response('Method not allowed', { status: 405 });
}
