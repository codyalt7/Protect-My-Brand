// Vercel function: POST /api/commas-webhook. Registered with Commas through the
// webhook subscriptions API (scripts/commas-webhook-setup.mjs).
// Env: COMMAS_WEBHOOK_SECRET (the subscription's secret_key), SUPABASE_URL,
// SUPABASE_SECRET_KEY, INNGEST_EVENT_KEY, RESEND_API_KEY (alerts).

import { handleCommasWebhook } from '../lib/commas-webhook.mjs';
import { supabase } from '../lib/supabase-rest.mjs';

export async function POST(request) {
  const rawBody = await request.text();
  const headers = Object.fromEntries(request.headers);
  try {
    const { status, body } = await handleCommasWebhook({ rawBody, headers, db: lazyDb() });
    return Response.json(body, { status });
  } catch (e) {
    // Only reached if the event could not even be saved. Commas never retries, so
    // log loudly; the hourly purchase cross-check (lib/flows/commas-reconcile.mjs) is the backstop.
    console.error('commas-webhook', e?.message);
    return Response.json({ error: 'temporary failure' }, { status: 500 });
  }
}

// Connect to Supabase on first use, so a bad signature gets its 401 even before the keys are set.
function lazyDb() {
  let client;
  return new Proxy({}, { get: (_, method) => (...args) => (client ??= supabase())[method](...args) });
}

export function GET() {
  return new Response('Method not allowed', { status: 405 });
}
