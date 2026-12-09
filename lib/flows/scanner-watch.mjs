// Scanner watch: makes sure every accepted audit actually reaches the customer.
//
// The scanner (Branden's service) runs the scan and hands the finished report to
// /api/scan-complete, which emails it. If anything in that chain stops, the customer
// just waits. So for every production audit:
//   - /api/lead saves the scan session token the scanner gave the browser (private bucket),
//   - 12 minutes later (and again at 35 minutes and 2 hours) we check whether the report was delivered,
//   - if not, we ask the scanner for that scan's status and email the team where it's stuck.
// /api/scanner-status shows the same picture on demand (scanner up?, recent audits).
// Alerts carry the submission id and statuses only: never names, emails or findings.

import { logForReport } from './morning-report.mjs';
import { createHash } from 'node:crypto';
import { sendAlert } from './email.mjs';

export const SCANNER = {
  production: 'https://fabulous-comfort-production-e923.up.railway.app',
  staging: 'https://fabulous-comfort-staging.up.railway.app',
};
// The scanner only answers its allowed site origins.
const SITE_ORIGIN = { production: 'https://www.protectmybrand.com', staging: 'https://protect-my-brand-v2.vercel.app' };
const BUCKET = 'reports';
const TOKEN = /^[A-Za-z0-9._~+/=-]{8,2000}$/;
// Until the scanner posts reports to /api/scan-complete, it emails its own PDF, so a scan the
// scanner reports as finished counts as delivered. Set SCAN_HANDOFF_LIVE=1 once the site sends
// the report instead; then only a report the site received counts.
const FINISHED = new Set(['completed', 'verification_incomplete']);
const deliveredByScanner = (env, status) => env?.SCAN_HANDOFF_LIVE !== '1' && FINISHED.has(status);
export const scanKey = (submissionId) => createHash('sha256').update(`scan:${submissionId}`).digest('hex').slice(0, 32);
const pathFor = (submissionId) => `scanner/${scanKey(submissionId)}.json`;

/** What each scanner status means for a report that hasn't reached the customer. */
export const MEANING = {
  queued: 'The scanner accepted the audit but never started it: automatic pickup is not running, or its review row is missing or parked (the review system answers "held").',
  searching: 'The scanner is still searching. It is running much slower than usual or is stuck.',
  verifying: 'The scanner is still verifying results. It is running much slower than usual or is stuck.',
  building_report: 'The scanner is still building the report. It is running much slower than usual or is stuck.',
  completed: 'The scanner finished, but the report never reached our site (/api/scan-complete), or our site refused it as incomplete (check for a "Scanner report refused" alert).',
  verification_incomplete: 'The scanner finished (some matches unverified), but the report never reached our site (/api/scan-complete), or our site refused it as incomplete.',
  failed: 'The scan failed on the scanner side.',
  unknown: 'We could not read this scan’s status from the scanner.',
};

/** Saves the scanner's session token for this audit, so we can check on it later. */
export async function saveScanSession(db, { submissionId, token, environment, status = null }) {
  if (!submissionId || !TOKEN.test(String(token ?? ''))) return false;
  const record = { token, environment, status, saved_at: new Date().toISOString() };
  await db.putObject(BUCKET, pathFor(submissionId), JSON.stringify(record), 'application/json');
  return true;
}

export async function loadScanSession(db, submissionId) {
  if (!submissionId) return null;
  const raw = await db.getObject(BUCKET, pathFor(submissionId)).catch(() => null);
  if (!raw) return null;
  try { const s = JSON.parse(raw); return TOKEN.test(String(s.token ?? '')) ? s : null; } catch { return null; }
}

const withTimeout = (ms) => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);

/** Asks the scanner for one scan's status (the same session endpoint the site uses). */
export async function scannerStatus({ fetchImpl = fetch, environment = 'production', token }) {
  try {
    const res = await fetchImpl(`${SCANNER[environment]}/public/free-scan/session`, {
      headers: { accept: 'application/json', authorization: `Bearer ${token}`, origin: SITE_ORIGIN[environment] },
      signal: withTimeout(8000),
    });
    if (!res.ok) return { status: 'unknown', http: res.status };
    const p = await res.json().catch(() => ({}));
    if (p?.session_authorized !== true) return { status: 'unknown', http: res.status, note: 'session not authorized (expired?)' };
    const scan = p.scan || p;
    return { status: typeof scan.status === 'string' ? scan.status : 'unknown', http: res.status };
  } catch (e) {
    return { status: 'unknown', error: e?.name === 'TimeoutError' ? 'timeout' : 'unreachable' };
  }
}

/** Is the scanner service answering at all? Any HTTP reply (even 401 without a token) means it is up. */
export async function scannerPing({ fetchImpl = fetch, environment = 'production' }) {
  const started = Date.now();
  try {
    const res = await fetchImpl(`${SCANNER[environment]}/public/free-scan/session`, {
      headers: { accept: 'application/json', origin: SITE_ORIGIN[environment] }, signal: withTimeout(8000),
    });
    return { up: res.status < 500, http: res.status, ms: Date.now() - started };
  } catch (e) {
    return { up: false, error: e?.name === 'TimeoutError' ? 'timeout' : 'unreachable', ms: Date.now() - started };
  }
}

// Waits run one after another: 12 minutes, 35 minutes, 2 hours after the form.
// Reports go out within 5 minutes (9 Dec 2026; 10 before), so one still missing at 12 is
// a broken promise to a real customer and the team hears right away.
const CHECKS = [
  { wait: '12m', label: '12 minutes' },
  { wait: '23m', label: '35 minutes' },
  { wait: '85m', label: '2 hours' },
];

/** Inngest handler for pmb/lead.created: alert the team when an audit isn't delivered in time. */
export async function scanWatch({ event, step }, deps) {
  const d = event.data || {};
  if (d.environment !== 'production' || !d.submission_id) return { skipped: 'not a production audit' };
  for (const c of CHECKS) {
    await step.sleep(`wait-${c.wait}`, c.wait);
    const check = await step.run(`check-${c.wait}`, async () => {
      const audit = await deps.db.selectOne('audits', { submission_id: d.submission_id }, 'id,status');
      if (audit?.status === 'completed') return { delivered: true };
      const session = await loadScanSession(deps.db, d.submission_id);
      const scanner = session
        ? await scannerStatus({ fetchImpl: deps.fetchImpl, environment: 'production', token: session.token })
        : { status: 'unknown', note: 'no scan session saved for this audit' };
      if (deliveredByScanner(deps.env, scanner.status)) return { delivered: true, by: 'scanner email' };
      const ping = scanner.status === 'unknown' ? await scannerPing({ fetchImpl: deps.fetchImpl, environment: 'production' }) : null;
      return { delivered: false, scanner, ping };
    });
    if (check.delivered) return { delivered: true, checkedAt: c.label };
    await step.run(`log-${c.wait}`, () => logForReport(deps.db, { id: `scanner-not-delivered-${c.wait}-${d.submission_id}`, source: 'scanner', type: 'not_delivered', payload: { request_id: String(d.submission_id).slice(0, 8), reason: c.wait } }));
    await step.run(`alert-${c.wait}`, () => sendAlert({
      env: deps.env, fetchImpl: deps.fetchImpl, idempotencyKey: `scan-late-${c.wait}-${d.submission_id}`,
      subject: `Audit not delivered after ${c.label} (${d.submission_id})`,
      lines: [
        `A ${d.auditType || 'personal'} audit requested ${c.label} ago has not reached the customer.`,
        `Submission: ${d.submission_id}`,
        '',
        `Scanner says: ${check.scanner.status}${check.scanner.http ? ` (HTTP ${check.scanner.http})` : ''}${check.scanner.error ? ` (${check.scanner.error})` : ''}${check.scanner.note ? ` (${check.scanner.note})` : ''}`,
        `What it means: ${MEANING[check.scanner.status] || MEANING.unknown}`,
        check.ping ? `Scanner service: ${check.ping.up ? 'up' : 'DOWN'}${check.ping.http ? ` (HTTP ${check.ping.http})` : ''}${check.ping.error ? ` (${check.ping.error})` : ''}` : '',
        '',
        'Send this to the scanner side. Live status of recent audits: GET https://www.protectmybrand.com/api/scanner-status (Authorization: Bearer <scan check secret>).',
      ],
    }));
  }
  return { delivered: false };
}

/** Data for /api/scanner-status: is the scanner up, and where are recent audits? No names or emails. */
export async function scannerOverview({ db, fetchImpl = fetch, limit = 10, env = process.env }) {
  const [production, staging] = await Promise.all([scannerPing({ fetchImpl, environment: 'production' }), scannerPing({ fetchImpl, environment: 'staging' })]);
  const rows = await db.selectMany('audits', { select: 'submission_id,audit_type,status,created_at,completed_at', order: 'created_at.desc', limit: String(limit) });
  const now = Date.now();
  const audits = await Promise.all((rows || []).map(async (r) => {
    const minutes = Math.round((now - Date.parse(r.created_at)) / 60000);
    let scanner = null;
    if (r.status !== 'completed') {
      const session = await loadScanSession(db, r.submission_id);
      scanner = session ? (await scannerStatus({ fetchImpl, environment: session.environment || 'production', token: session.token })).status : 'no session saved';
    }
    const delivered = r.status === 'completed' || deliveredByScanner(env, scanner);
    return { submission: String(r.submission_id).slice(0, 8), type: r.audit_type, ours: r.status, minutes_ago: minutes, delivered, delivered_by: r.status === 'completed' ? 'site' : delivered ? 'scanner email' : undefined, scanner, meaning: !delivered && scanner && MEANING[scanner] ? MEANING[scanner] : undefined };
  }));
  const last = await db.selectMany('audits', { select: 'completed_at', status: 'eq.completed', order: 'completed_at.desc', limit: '1' });
  return {
    checked_at: new Date().toISOString(),
    scanner: { production, staging },
    last_report_delivered: last?.[0]?.completed_at ?? null,
    waiting: audits.filter((a) => !a.delivered).length,
    audits,
  };
}
