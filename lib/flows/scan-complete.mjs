// POST /api/scan-complete: the scanner hands over a finished report (report-kit
// JSON, schema/audit-report.schema.json), signed with SCAN_HANDOFF_SECRET.
// We validate and render it, save it privately, then hand delivery to the flows
// (pmb/report.ready -> report email, then follow-ups on day 2 and 5).

import { verifyHandoff, prepareReport, reportToken, linkSecret } from './report.mjs';
import { settings } from './settings.mjs';
import { firstNameFor } from './lead.mjs';
import { sendAlert } from './email.mjs';
import { checkReadiness } from '../../report-kit/readiness.mjs';
import { logForReport } from './morning-report.mjs';

const errorsOf = (e) => String(e.message).split('\n- ').slice(1).filter(Boolean);

export async function handleScanComplete({ rawBody, headers, env = process.env, db, send, fetchImpl = fetch, alert = sendAlert }) {
  if (!verifyHandoff(rawBody, headers, env.SCAN_HANDOFF_SECRET)) return { status: 401, body: { error: 'invalid signature' } };
  let report;
  try { report = JSON.parse(rawBody); } catch { return { status: 400, body: { error: 'invalid json' } }; }
  const email = String(report?.recipient?.email ?? '').trim().toLowerCase();
  const reportId = String(report?.report_id ?? '').slice(0, 100);
  if (!email || !reportId || !report?.subject?.name) return { status: 400, body: { error: 'report_id, subject.name and recipient.email are required' } };

  // Checkout links are ours to set (this site's Whop plans), never the scanner's.
  if (report.engagement) for (const k of ['checkout_url', 'upgrade_checkout_url', 'protect_checkout_url', 'bundle_checkout_url']) delete report.engagement[k];

  // Business wins: a business page or choice on our form, or a business name
  // the scanner recognised. The form's picker is off, so the stored type is
  // "personal" by default and must not undo the scanner's business call
  // (8 Dec 2026: "Protect My Brand" was sent as a personal audit, "Hi Protect,").
  const requested = await Promise.resolve(db.selectOne('audits', { submission_id: reportId }, 'audit_type')).catch(() => null);
  if (requested?.audit_type === 'business') report.subject.audit_type = 'business';
  else if (report.subject.audit_type !== 'business') report.subject.audit_type = 'personal';

  // 1. Validate before writing anything. The scanner gets the full error list back.
  let checked;
  try { checked = await prepareReport(report, { env, fetchImpl }); }
  catch (e) { return { status: 422, body: { error: 'report not valid', errors: errorsOf(e).length ? errorsOf(e) : [String(e.message)] } }; }

  // 1b. Readiness: is anything missing that the report needs (AI answers, the AI
  // Overview's text, snippets, positions, presence, Business Profile...)? The list goes
  // back in the response every time. With REQUIRE_SCANNER_READY=1 a report missing a
  // "must" is refused (422, nothing saved) instead of delivered.
  const readiness = checkReadiness(report);
  const gaps = readiness.missing.filter((m) => m.level === 'must');
  const readinessBody = { ready: readiness.ready, must: readiness.must, should: readiness.should, missing: readiness.missing };
  const gapLines = gaps.map((m) => `- ${m.label}${m.detail ? `: ${m.detail}` : ''}`);
  // Team alert: the report id and the missing items only, never names or findings.
  const alertGaps = async (refused) => {
    await logForReport(db, { id: `scanner-report-gaps-${reportId}`, source: 'scanner', type: 'report_gaps', payload: { request_id: reportId.slice(0, 8), reason: refused ? 'refused' : 'delivered' } });
    try {
      await alert({
        env, fetchImpl, idempotencyKey: `${refused ? 'refused' : 'gaps'}-${reportId}`,
        subject: refused ? `Scanner report refused: incomplete (${reportId})` : `Scanner report missing data (${reportId})`,
        lines: [
          refused
            ? `Report ${report.report_id} was refused because the scanner left out data the report needs. The customer has NOT received it yet.`
            : `Report ${report.report_id} was delivered, but the scanner left out data the report needs:`,
          '',
          ...gapLines,
          '',
          refused
            ? 'Nothing was saved or sent. The scanner side must add these and send the report again.'
            : 'The customer got the report without these parts. Send this list to the scanner side.',
          'Check any report file with: node report-kit/readiness.mjs audit.json',
        ],
      });
    } catch (e) { console.error('readiness alert', e); }
  };
  if (!readiness.ready && env.REQUIRE_SCANNER_READY === '1') {
    await alertGaps(true);
    return { status: 422, body: { error: 'report incomplete', errors: gapLines.map((l) => l.slice(2)), readiness: readinessBody } };
  }

  // 2. Already delivered? A retried hand-off must not send a second email. A
  // correction (report.correction, sent by the operator for a report already
  // out) replaces the stored report and sends one "Corrected" email instead.
  const correcting = typeof report.correction?.note === 'string' && report.correction.note.trim() !== '';
  const existing = await db.selectOne('audits', { submission_id: reportId }, 'id,status');
  let alreadySent = false;
  if (existing) {
    const sent = await db.selectOne('reports', { audit_id: existing.id }, 'id,sent_at');
    alreadySent = !!sent?.sent_at;
    if (alreadySent && !correcting) return { status: 200, body: { ok: true, duplicate: true, audit_id: existing.id } };
  }
  if (correcting && !alreadySent) return { status: 409, body: { error: 'nothing to correct: no report was sent for this audit yet' } };

  // 3. Save the person and the audit.
  const auditType = report.subject.audit_type === 'business' ? 'business' : 'personal';
  const first = String(report.recipient.first_name ?? '').trim() || firstNameFor(report.subject.name, auditType);
  const person = await db.upsert('people', { email, ...(first ? { first_name: first } : {}) }, 'email');
  const { score, recommendation: rec } = checked;
  const audit = await db.upsert('audits', {
    submission_id: reportId, person_id: person?.id ?? null, subject_name: report.subject.name, audit_type: auditType,
    status: 'completed', report, completed_at: new Date().toISOString(),
    reputation_score: score.reputation.scored ? score.reputation.value : null, visibility_score: score.visibility.value,
    recommended_plan: report.engagement?.plan_name || rec.plan || null, recommended_rule: rec.rule ?? null,
  }, 'submission_id');

  // 4. Render with the private link and store the files.
  const s = settings(env);
  const reportUrl = `${s.site}/api/report?t=${reportToken(audit.id, linkSecret(env))}`;
  const final = await prepareReport(report, { env, fetchImpl, reportUrl, plans: checked.plans });
  const base = `audits/${audit.id}`;
  await db.putObject('reports', `${base}/report.html`, final.files['report.html']);
  await db.putObject('reports', `${base}/email.html`, final.files['email-report.html']);
  await db.putObject('reports', `${base}/email.txt`, final.files['email-report.txt'], 'text/plain; charset=utf-8');
  if (!(await db.selectOne('reports', { audit_id: audit.id }, 'id'))) await db.insertOnce('reports', { audit_id: audit.id, pdf_path: `${base}/report.html` });

  // 5. Hand delivery to the flows.
  const plan = report.engagement?.plan_name || rec.plan || null;
  const planEntry = plan ? checked.plans.find((p) => p.name === plan) : null;
  if (correcting) {
    // One email, no new follow-ups: the first report's follow-ups are already running.
    await send('pmb/report.corrected', {
      audit_id: audit.id, report_id: reportId, email, person_id: person?.id ?? null,
      email_subject: final.files['email-subject.txt'].trim(),
    }, env, `report-${reportId}-correction-${String(report.search?.completed_at ?? '').slice(0, 40)}`);
    return { status: 202, body: { ok: true, corrected: true, audit_id: audit.id, plan, rule: rec.rule ?? null, warnings: final.warnings, readiness: readinessBody } };
  }
  await send('pmb/report.ready', {
    audit_id: audit.id, report_id: reportId, email, first, subject: report.subject.name, auditType,
    person_id: person?.id ?? null, report_url: reportUrl, email_subject: final.files['email-subject.txt'].trim(),
    plan, plan_checkout_url: planEntry?.checkout_url ?? null,
    plan_price: planEntry ? `${planEntry.price}${planEntry.per?.startsWith('/') ? planEntry.per : ` ${planEntry.per ?? ''}`}`.trim() : null,
  }, env, `report-${reportId}`);
  // 6. Tell the team when a delivered report was missing something it needs.
  if (!readiness.ready) await alertGaps(false);
  return { status: 202, body: { ok: true, audit_id: audit.id, plan, rule: rec.rule ?? null, warnings: final.warnings, readiness: readinessBody } };
}
