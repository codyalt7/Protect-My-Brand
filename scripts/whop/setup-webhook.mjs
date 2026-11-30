// Creates the Whop webhook that points at our payment endpoint, and stores its
// signing secret in Vercel: WHOP_WEBHOOK_SECRET for live Whop, WHOP_SANDBOX_WEBHOOK_SECRET
// for the sandbox (one endpoint verifies both). The secret is never printed.
//
//   npm run whop:webhook -- --url https://protect-my-brand-v2.vercel.app/api/whop-webhook
//
// Defaults to the Whop sandbox. Live Whop needs --production and WHOP_CONFIRM_PRODUCTION=yes.
// Vercel target: VERCEL_PROJECT_ID and VERCEL_TEAM_ID (defaults below), token from
// VERCEL_TOKEN or the session proxy.

import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const arg = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const production = args.includes('--production');
if (production && process.env.WHOP_CONFIRM_PRODUCTION !== 'yes') {
  console.error('Refusing to touch live Whop without WHOP_CONFIRM_PRODUCTION=yes');
  process.exit(2);
}
const url = arg('--url');
if (!url || !/^https:\/\//.test(url)) { console.error('Pass --url https://.../api/whop-webhook'); process.exit(2); }

const planMap = (() => { try { return JSON.parse(readFileSync(new URL(`../../whop/plans.${production ? 'production' : 'sandbox'}.json`, import.meta.url), 'utf8')); } catch { return {}; } })();
const ACCOUNT = process.env.WHOP_ACCOUNT_ID || planMap.account_id;
if (!ACCOUNT) { console.error('No Whop account ID: set WHOP_ACCOUNT_ID or run npm run whop:sync first'); process.exit(2); }
const WHOP = production ? 'https://api.whop.com/api/v1' : 'https://sandbox-api.whop.com/api/v1';
const WHOP_HEADERS = {
  Authorization: `Bearer ${process.env.WHOP_API_KEY || 'proxy-injected'}`,
  'Api-Version-Date': '2026-11-04-1',
  'Content-Type': 'application/json',
};
const VERCEL_PROJECT = process.env.VERCEL_PROJECT_ID || 'prj_nShG4xOlkR4r4pTqeeUmoDJHyJ2i';
const VERCEL_TEAM = process.env.VERCEL_TEAM_ID || 'team_h7R5AMeNLM3HlskIiB0hWDrq';
const VERCEL_HEADERS = { Authorization: `Bearer ${process.env.VERCEL_TOKEN || 'proxy-injected'}`, 'Content-Type': 'application/json' };
// Events the handler in lib/whop-webhook.mjs acts on.
const EVENTS = ['payment.succeeded', 'payment.failed', 'refund.created', 'dispute.created', 'membership.activated', 'membership.updated'];

async function call(base, headers, method, path, body) {
  const res = await fetch(`${base}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : {};
}

const existing = (await call(WHOP, WHOP_HEADERS, 'GET', `/webhooks?account_id=${ACCOUNT}&first=100`)).data ?? [];
const same = existing.filter((w) => w.url === url);
if (same.length && !args.includes('--replace')) {
  console.log(`A webhook for this URL already exists (${same.map((w) => w.id).join(', ')}). Whop shows its secret only once, at creation.`);
  console.log('Run again with --replace to delete it and create a new one with a fresh secret.');
  process.exit(0);
}
for (const w of same) { await call(WHOP, WHOP_HEADERS, 'DELETE', `/webhooks/${w.id}`); console.log(`deleted old webhook ${w.id}`); }

const hook = await call(WHOP, WHOP_HEADERS, 'POST', '/webhooks', {
  resource_id: ACCOUNT, url, events: EVENTS, api_version_date: '2026-11-04-1', title: `Protect My Brand payments (${production ? 'live' : 'sandbox'})`,
});
if (!hook.webhook_secret) throw new Error('Whop did not return a webhook secret');
console.log(`created webhook ${hook.id} -> ${hook.url}`);
console.log(`events: ${(hook.events ?? []).join(', ')}`);

const target = ['production', 'preview'];
const secretName = production ? 'WHOP_WEBHOOK_SECRET' : 'WHOP_SANDBOX_WEBHOOK_SECRET';
await call('https://api.vercel.com', VERCEL_HEADERS, 'POST', `/v10/projects/${VERCEL_PROJECT}/env?teamId=${VERCEL_TEAM}&upsert=true`, {
  key: secretName, value: hook.webhook_secret, type: 'sensitive', target,
});
console.log(`saved ${secretName} in Vercel (${target.join(', ')}); redeploy for it to take effect`);
