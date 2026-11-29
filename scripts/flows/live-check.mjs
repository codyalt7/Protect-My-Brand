// Live check of the Whop webhook handler against the real Supabase project:
// sends one signed test payment through the handler, confirms the rows, then
// deletes everything it created. Run: npm run flows:live-check
import { Webhook } from 'standardwebhooks';
import { handleWhopWebhook } from '../../lib/whop-webhook.mjs';
import { supabase } from '../../lib/supabase-rest.mjs';

const env = {
  SUPABASE_URL: process.env.SUPABASE_URL || 'https://dlpovwfuwfriydznwajk.supabase.co',
  SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY || 'proxy-injected', // the network proxy injects the real key here
  WHOP_WEBHOOK_SECRET: 'ws_live_check_only',
  WHOP_ENVIRONMENT: 'sandbox',
};
const db = supabase(env);
const stamp = Date.now();
const email = `webhook-check+${stamp}@example.com`;
const msgId = `msg_check_${stamp}`;
const body = JSON.stringify({ id: `evt_check_${stamp}`, type: 'payment.succeeded', data: { id: `pay_check_${stamp}`, customer_email: email, variant_id: 'plan_3Gf1ltmZsYWKe', total: 2500, currency: 'usd' } });
const now = new Date();
const headers = { 'webhook-id': msgId, 'webhook-timestamp': String(Math.floor(now / 1000)), 'webhook-signature': new Webhook(Buffer.from(env.WHOP_WEBHOOK_SECRET).toString('base64')).sign(msgId, now, body) };

let ok = false;
try {
  const r = await handleWhopWebhook({ rawBody: body, headers, env, db, send: async () => {} });
  const order = await db.selectOne('orders', { whop_payment_id: `pay_check_${stamp}` });
  const person = await db.selectOne('people', { email });
  const recorded = await db.selectOne('webhook_events', { id: msgId }, 'id');
  console.log('handler:', r.status, JSON.stringify(r.body));
  console.log('order saved:', !!order, order && `${order.plan_name} ${order.amount_cents} ${order.status}`);
  console.log('customer saved:', !!person, '| delivery recorded:', !!recorded);
  const dup = await handleWhopWebhook({ rawBody: body, headers, env, db, send: async () => {} });
  console.log('same delivery again:', JSON.stringify(dup.body));
  ok = r.status === 200 && order?.plan_name === 'Repair Core' && order?.person_id === person?.id && !!recorded && dup.body.duplicate === true;
} finally {
  await db.remove('orders', { whop_payment_id: `pay_check_${stamp}` }).catch(() => {});
  await db.remove('people', { email }).catch(() => {});
  await db.remove('webhook_events', { id: msgId }).catch(() => {});
  const left = await db.selectOne('people', { email });
  console.log('cleaned up:', !left);
}
console.log(ok ? 'LIVE CHECK PASSED' : 'LIVE CHECK FAILED');
process.exit(ok ? 0 : 1);
