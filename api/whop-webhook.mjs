// Vercel function: POST /api/whop-webhook. Point the Whop webhook here.
// Env: WHOP_WEBHOOK_SECRET (ws_...), WHOP_ENVIRONMENT (sandbox|production),
// SUPABASE_URL, SUPABASE_SECRET_KEY, INNGEST_EVENT_KEY (optional until flows are live).

import { handleWhopWebhook } from '../lib/whop-webhook.mjs';
import { supabase } from '../lib/supabase-rest.mjs';

export async function POST(request) {
  const rawBody = await request.text();
  const headers = Object.fromEntries(request.headers);
  try {
    const { status, body } = await handleWhopWebhook({ rawBody, headers, db: supabase() });
    return Response.json(body, { status });
  } catch (e) {
    // 500 makes Whop retry; the delivery is recorded only once, so a retry is safe.
    console.error('whop-webhook', e);
    return Response.json({ error: 'temporary failure' }, { status: 500 });
  }
}

export function GET() {
  return new Response('Method not allowed', { status: 405 });
}
