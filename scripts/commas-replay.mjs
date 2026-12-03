// Re-process saved Commas webhook events (webhook_events, source "commas") after a
// failure alert. Commas never redelivers, so this is the way to finish one.
//
//   node scripts/commas-replay.mjs <webhook_events id> [...]
//
// Env: SUPABASE_URL, SUPABASE_SECRET_KEY, INNGEST_EVENT_KEY. Safe to repeat: orders
// and memberships are upserts, report lines are insert-once, and the purchase
// event carries the same ID as the original, so Inngest drops a repeat.

import { supabase } from '../lib/supabase-rest.mjs';
import { processEvent } from '../lib/commas-webhook.mjs';

const ids = process.argv.slice(2);
if (!ids.length) { console.error('Give one or more webhook_events ids (commas-...).'); process.exit(1); }
const db = supabase();
for (const id of ids) {
  const row = await db.selectOne('webhook_events', { id }, 'id,source,type,payload');
  if (!row || row.source !== 'commas') { console.log(`${id}: not a saved Commas event`); continue; }
  if (row.payload?.test) { console.log(`${id}: test event, skipped`); continue; }
  const out = await processEvent({ id: row.payload.id, type: row.type, data: row.payload.data, created_at: row.payload.created_at }, { db });
  console.log(`${id}: ${row.type} -> ${JSON.stringify(out)}`);
}
