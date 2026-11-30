// POST /api/scan-check: the scanner's test receiver (dry run).
//
// Same request as /api/scan-complete (report-kit JSON, signed the same way), but
// signed with its own secret, SCAN_CHECK_SECRET, and it has no side effects:
// nothing is saved, no email is sent, no follow-up starts, no team alert. It runs
// the full check (schema, strict rules, scoring, plan choice, readiness) and
// renders the report and email exactly as a customer would get them, then returns
// it all in the response. Use it for scanner development and staging; use
// /api/scan-complete only for approved, real deliveries.

import { verifyHandoff, prepareReport } from './report.mjs';
import { settings } from './settings.mjs';
import { checkReadiness } from '../../report-kit/readiness.mjs';

const errorsOf = (e) => String(e.message).split('\n- ').slice(1).filter(Boolean);

export async function handleScanCheck({ rawBody, headers, env = process.env, fetchImpl = fetch, render = false }) {
  if (!env.SCAN_CHECK_SECRET) return { status: 503, body: { error: 'test receiver not configured' } };
  if (!verifyHandoff(rawBody, headers, env.SCAN_CHECK_SECRET)) return { status: 401, body: { error: 'invalid signature' } };
  let report;
  try { report = JSON.parse(rawBody); } catch { return { status: 400, body: { error: 'invalid json' } }; }
  if (!report?.recipient?.email || !report?.report_id || !report?.subject?.name) {
    return { status: 400, body: { error: 'report_id, subject.name and recipient.email are required' } };
  }
  if (report.engagement) for (const k of ['checkout_url', 'upgrade_checkout_url', 'protect_checkout_url', 'bundle_checkout_url']) delete report.engagement[k];

  let out;
  try {
    // A placeholder link stands in for the private report link a real delivery gets.
    out = await prepareReport(report, { env, fetchImpl, reportUrl: `${settings(env).site}/api/report?t=DRY-RUN-PREVIEW` });
  } catch (e) {
    return { status: 422, body: { dry_run: true, error: 'report not valid', errors: errorsOf(e).length ? errorsOf(e) : [String(e.message)] } };
  }
  const readiness = checkReadiness(report);
  const readinessBody = { ready: readiness.ready, must: readiness.must, should: readiness.should, missing: readiness.missing };
  // Mirror the live rule: with REQUIRE_SCANNER_READY=1 the live receiver refuses a
  // report missing a "must" item, so the test receiver says so too.
  if (!readiness.ready && env.REQUIRE_SCANNER_READY === '1') {
    const errors = readiness.missing.filter((m) => m.level === 'must').map((m) => `${m.label}${m.detail ? `: ${m.detail}` : ''}`);
    return { status: 422, body: { dry_run: true, error: 'report incomplete: the live receiver would refuse it', errors, readiness: readinessBody } };
  }
  const { score, recommendation: rec } = out;
  const plan = report.engagement?.plan_name || rec.plan || null;
  const body = {
    ok: true,
    dry_run: true,
    note: 'Nothing was saved or sent. A real delivery goes to /api/scan-complete.',
    report_id: report.report_id,
    plan, rule: rec.rule ?? null, plan_reason: rec.reason ?? null,
    scores: {
      reputation: score.reputation.scored ? { value: score.reputation.value, band: score.reputation.band, confidence: score.reputation.confidence } : { scored: false, band: score.reputation.band },
      visibility: { value: score.visibility.value, band: score.visibility.band },
    },
    email_subject: out.files['email-subject.txt'].trim(),
    warnings: out.warnings,
    readiness: readinessBody,
  };
  // ?render=1: the rendered report and email, to open and look at.
  if (render) body.files = { 'report.html': out.files['report.html'], 'email-report.html': out.files['email-report.html'], 'email-report.txt': out.files['email-report.txt'] };
  return { status: 200, body };
}
