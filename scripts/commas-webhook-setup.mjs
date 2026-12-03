// Register the site's Commas webhook and store its signing secret in Vercel.
// The secret goes straight from Commas' response into the Vercel environment
// variable COMMAS_WEBHOOK_SECRET; it is never printed or written to disk.
//
//   node scripts/commas-webhook-setup.mjs             list subscriptions (no changes)
//   node scripts/commas-webhook-setup.mjs --create    create it (once) and store the secret
//   node scripts/commas-webhook-setup.mjs --test <id> [event_type]   send Commas' test event
//
// Env: COMMAS_API_KEY (x-api-key; the cloud proxy supplies the saved key), and for
// --create: VERCEL_TOKEN (proxy-supplied), VERCEL_PROJECT_ID, VERCEL_TEAM_ID.
// Redeploy production afterwards so the function reads the new variable.

const BASE = process.env.COMMAS_API_BASE || 'https://www.fanbasis.com/public-api';
const KEY = process.env.COMMAS_API_KEY || 'set-by-proxy';
const URL_ = process.env.COMMAS_WEBHOOK_URL || 'https://www.protectmybrand.com/api/commas-webhook';
const EVENTS = [
  'payment.succeeded', 'payment.failed', 'product.purchased',
  'subscription.created', 'subscription.renewed', 'subscription.completed', 'subscription.canceled', 'subscription.past_due', 'subscription.recovered',
  'refund.created', 'dispute.created', 'dispute.updated',
];

async function commas(method, path, body) {
  const res = await fetch(BASE + path, { method, headers: { 'x-api-key': KEY, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

const args = process.argv.slice(2);
const list = (await commas('GET', '/webhook-subscriptions')).data ?? [];
console.log(`Webhook subscriptions: ${list.length}`);
for (const s of list) console.log(`  ${s.id}  ${s.is_active ? 'active' : 'inactive'}  ${s.webhook_url}  [${(s.event_types || []).join(', ')}]  last used ${s.last_used_at || 'never'}`);

if (args[0] === '--test') {
  const id = args[1] || list.find((s) => s.webhook_url === URL_)?.id;
  if (!id) throw new Error('No subscription for this site yet.');
  const r = await commas('POST', `/webhook-subscriptions/${id}/test`, { event_type: args[2] || 'payment.succeeded' });
  console.log('Test event:', JSON.stringify(r.data));
} else if (args[0] === '--create') {
  if (list.some((s) => s.webhook_url === URL_)) {
    console.log(`Already registered for ${URL_}; not creating another. Delete it in Commas first to rotate the secret.`);
  } else {
    for (const v of ['VERCEL_PROJECT_ID', 'VERCEL_TEAM_ID']) if (!process.env[v]) throw new Error(`${v} is required with --create`);
    const created = (await commas('POST', '/webhook-subscriptions', { webhook_url: URL_, event_types: EVENTS })).data;
    const secret = created?.secret_key;
    if (!secret) throw new Error(`Created subscription ${created?.id} but Commas returned no secret_key`);
    const res = await fetch(`https://api.vercel.com/v10/projects/${process.env.VERCEL_PROJECT_ID}/env?upsert=true&teamId=${process.env.VERCEL_TEAM_ID}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.VERCEL_TOKEN || 'set-by-proxy'}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'COMMAS_WEBHOOK_SECRET', value: secret, type: 'encrypted', target: ['production', 'preview'] }),
    });
    if (!res.ok) throw new Error(`Subscription ${created.id} created, but saving the secret in Vercel failed (${res.status}). Delete the subscription and run again.`);
    console.log(`Created subscription ${created.id} for ${URL_} (${EVENTS.length} event types). Secret saved in Vercel as COMMAS_WEBHOOK_SECRET. Redeploy production now.`);
  }
}
