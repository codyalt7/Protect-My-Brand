// Scanner alerts, in our hands. The scanner (pmb-backend, tools/free_scan/team_alert.js)
// posts { kind, request_id, reason, provider, ratio } to AGENT_SCAN_ALERT_URL with the
// shared secret in x-pmb-alert-secret. Pointing that URL here (/api/scanner-alert) turns each
// one into a plain-language email to the team (ALERT_EMAIL). No names, emails or findings:
// the scanner never sends them, and we drop anything outside the allowlist.

import { timingSafeEqual } from 'node:crypto';
import { sendAlert } from './email.mjs';

const KINDS = {
  agent_scan_requested: ['Scan sent to the manual queue', 'The automatic scan could not finish or deliver this request, so the scanner put it on the analyst queue. With nobody on that queue, it needs a retry.'],
  free_scan_handoff: ['Report not delivered', 'The finished report could not be delivered to the site.'],
  free_scan_budget: ['Daily spending cap reached', 'New requests are saved and run at 8:00 AM Eastern. Visitors are told when their report will arrive.'],
  free_scan_eta_passed: ['A promised delivery time has passed', 'A saved request is past the time the visitor was told.'],
  free_scan_held: ['Request held', 'The scanner held this request instead of scanning it.'],
  free_scan_identity_none: ['"None of these are me"', 'The visitor said none of the matched results are theirs. The report may need a closer look.'],
  free_scan_model: ['AI step failed', 'The OpenAI step that sorts results and writes the report failed for this request.'],
  free_scan_canary: ['Daily scanner check failed', 'The scanner re-ran an audit we know the truth about, and the result changed. The reason names the check and what differed (for example owner-frozen_score-above-49). Customers may be getting the same wrong result: look before more audits go out.'],
};
const REASONS = {
  'daily-cap': 'the 100-a-day scan limit was reached',
  budget: 'the daily dollar cap was reached',
  'balance-floor': 'the DataForSEO balance is under $5: top it up',
  'balance-check-failed': 'the DataForSEO balance could not be checked',
  'automation-off': 'automatic scans are switched off (FREE_SCAN_AUTOMATION=off)',
  missing_credentials: 'a search or AI key is missing on the scanner',
  secret_missing: 'the site handoff secret is missing on the scanner',
  fallback_failed: 'the backup email also failed',
  deadline: 'the scan hit its 15-minute cutoff',
};
const SAFE = /^[a-z0-9_-]{1,80}$/;

export function authorized(headers, secret) {
  const given = String(headers['x-pmb-alert-secret'] || '').trim() || String(headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!secret || !given) return false;
  const a = Buffer.from(String(secret)); const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function handleScannerAlert({ body, headers, env = process.env, fetchImpl = fetch, alert = sendAlert }) {
  if (!authorized(headers, env.SCANNER_ALERT_SECRET)) return { status: 401, body: { error: 'unauthorized' } };
  const kind = SAFE.test(String(body?.kind || '')) ? String(body.kind) : 'free_scan_notice';
  const requestId = /^[A-Za-z0-9_-]{1,100}$/.test(String(body?.request_id || '')) ? String(body.request_id) : null;
  const reason = SAFE.test(String(body?.reason || '')) ? String(body.reason) : null;
  const provider = body?.provider === 'dfs' ? 'DataForSEO' : body?.provider === 'llm' ? 'OpenAI' : null;
  const ratio = Number.isFinite(Number(body?.ratio)) ? Math.round(Number(body.ratio) * 100) : null;
  const [title, meaning] = KINDS[kind] || ['Scanner notice', 'The scanner sent a notice.'];
  await alert({
    env, fetchImpl, idempotencyKey: `scanner-${kind}-${requestId || 'none'}-${reason || 'none'}`,
    subject: `Scanner: ${title}${requestId ? ` (${requestId.slice(0, 8)})` : ''}`,
    lines: [
      meaning,
      '',
      requestId ? `Request: ${requestId}` : '',
      reason ? `Reason: ${REASONS[reason] || reason}` : '',
      provider ? `Service: ${provider}${ratio !== null ? ` (${ratio}% of today's cap used)` : ''}` : '',
      '',
      'Live status: GET https://www.protectmybrand.com/api/scanner-status (Authorization: Bearer <scan check secret>).',
    ],
  });
  return { status: 200, body: { ok: true } };
}
