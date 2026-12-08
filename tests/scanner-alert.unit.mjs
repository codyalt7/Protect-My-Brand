// Offline checks for /api/scanner-alert (lib/flows/scanner-alert.mjs). Run: npm run test:flows
import { handleScannerAlert } from '../lib/flows/scanner-alert.mjs';

let failed = 0;
const check = async (name, fn) => { try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message}`); } };
const assert = (c, m) => { if (!c) throw new Error(m); };
const ENV = { SCANNER_ALERT_SECRET: 's3cret-value-123' };
const capture = () => { const sent = []; const fn = async (a) => { sent.push(a); return { sent: true }; }; fn.sent = sent; return fn; };

await check('rejects a missing or wrong secret', async () => {
  const a = capture();
  assert((await handleScannerAlert({ body: { kind: 'free_scan_budget' }, headers: {}, env: ENV, alert: a })).status === 401, 'no secret accepted');
  assert((await handleScannerAlert({ body: { kind: 'free_scan_budget' }, headers: { 'x-pmb-alert-secret': 'nope' }, env: ENV, alert: a })).status === 401, 'wrong secret accepted');
  assert(a.sent.length === 0, 'alert sent without auth');
});

await check('a budget alert becomes a plain-language email (header or bearer secret)', async () => {
  const a = capture();
  const r = await handleScannerAlert({ body: { kind: 'free_scan_budget', request_id: 'req_123', reason: 'balance-floor', provider: 'dfs', ratio: 0.91 }, headers: { authorization: 'Bearer s3cret-value-123' }, env: ENV, alert: a });
  assert(r.status === 200 && a.sent.length === 1, JSON.stringify(r));
  const text = a.sent[0].lines.join('\n');
  assert(/Daily spending cap/.test(a.sent[0].subject) && /DataForSEO balance is under \$5/.test(text) && /91% of today/.test(text), text);
});

await check('drops anything outside the allowlist (no names or emails can pass)', async () => {
  const a = capture();
  await handleScannerAlert({ body: { kind: 'agent_scan_requested', request_id: 'pat@example.com', reason: 'Pat Doe <x>' }, headers: { 'x-pmb-alert-secret': 's3cret-value-123' }, env: ENV, alert: a });
  const all = JSON.stringify(a.sent[0]);
  assert(!/pat@|Pat Doe/.test(all) && /manual queue/.test(a.sent[0].subject), all);
});

await check('a report held for missing searches is emailed right away, in plain words', async () => {
  const a = capture();
  await handleScannerAlert({ body: { kind: 'free_scan_held', request_id: 'req_gap', reason: 'search-gaps' }, headers: { 'x-pmb-alert-secret': 's3cret-value-123' }, env: ENV, alert: a });
  assert(a.sent.length === 1, 'not emailed: ' + JSON.stringify(a.sent));
  const text = a.sent[0].lines.join('\n');
  assert(/held instead of going out with gaps/.test(text) && /2 and 6 hours/.test(text), text);
});

console.log(failed ? `\n${failed} scanner-alert check(s) failed` : '\nAll scanner-alert checks passed');
process.exit(failed ? 1 : 0);
