// Morning report (Cody, 2 Dec 2026): "I only want to be notified if there are
// errors with the scanner. Just give me a morning report of scans for the day
// and if there were purchases or calls booked."
//
// Real-time team email is for scanner errors only. Everything else the team used
// to get by email (purchases, failed payments, refunds, disputes, cancellations,
// "None of these are me", held audits, the daily check passing) is logged here
// and goes out once a day at 7:00 AM Eastern, together with the day's audits.
//
// The log is the webhook_events table (source "ops" for billing, "scanner" for
// what the scanner reported), so no new table is needed.

import { sendAlert } from './email.mjs';
import { settings } from './settings.mjs';
import { priceTestLines } from './experiments.mjs';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Record something for the next morning report (never throws: the report is not worth failing a flow for). */
export async function logForReport(db, { id, source = 'ops', type, payload = {} }) {
  if (!db?.insertOnce) return false;
  try {
    return await db.insertOnce('webhook_events', { id: String(id).slice(0, 200), source, type, payload });
  } catch (e) {
    console.error('morning-report log', e?.message);
    return false;
  }
}

const money = (cents) => (cents == null ? '' : `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const minutes = (ms) => Math.round(ms / 60000);
function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}
const eastern = (date, opts) => new Date(date).toLocaleString('en-US', { timeZone: 'America/New_York', ...opts });

// Scanner kinds that are errors (emailed when they happen) and the ones that are
// only notices (morning report). Kept in step with lib/flows/scanner-alert.mjs.
const SCANNER_ERROR_LABELS = {
  agent_scan_requested: 'out of automatic retries',
  free_scan_handoff: 'report not delivered to the site',
  free_scan_budget: 'daily spending cap reached',
  free_scan_eta_passed: 'a promised delivery time passed',
  free_scan_model: 'AI step failed',
  free_scan_held: 'audit held',
  not_delivered: 'audit not delivered in time',
  report_gaps: 'report missing data',
};

/** Builds the report for the 24 hours before `now`. Returns { subject, lines, counts }. */
export async function buildMorningReport({ db, now = new Date(), env = process.env }) {
  const since = new Date(now.getTime() - DAY_MS).toISOString();
  const s = settings(env);
  const audits = await db.selectMany('audits', {
    select: 'id,submission_id,audit_type,status,created_at,completed_at,reputation_score,recommended_plan',
    created_at: `gte.${since}`, order: 'created_at.asc', limit: '1000',
  });
  const ids = audits.map((a) => a.id);
  const reports = ids.length ? await db.selectMany('reports', { select: 'audit_id,sent_at', audit_id: `in.(${ids.join(',')})`, limit: '1000' }) : [];
  const sentAt = new Map(reports.filter((r) => r.sent_at).map((r) => [r.audit_id, r.sent_at]));
  const events = await db.selectMany('webhook_events', {
    select: 'id,source,type,received_at,payload', received_at: `gte.${since}`, source: 'in.(ops,scanner,booking,affiliate,lead)', order: 'received_at.asc', limit: '1000',
  });
  const corrected = await db.selectMany('email_events', { select: 'id', kind: 'eq.report_corrected', created_at: `gte.${since}`, limit: '1000' });
  const bookings = await db.selectMany('bookings', { select: 'starts_at,status,created_at', created_at: `gte.${since}`, order: 'created_at.asc', limit: '200' });

  // ---- Audits
  const personal = audits.filter((a) => a.audit_type === 'personal').length;
  const delivered = audits.filter((a) => sentAt.has(a.id));
  const waits = delivered.map((a) => new Date(sentAt.get(a.id)) - new Date(a.created_at)).filter((ms) => ms >= 0);
  const pending = audits.filter((a) => !sentAt.has(a.id));
  const scores = delivered.map((a) => a.reputation_score).filter((v) => v != null);
  const plans = {};
  for (const a of delivered) if (a.recommended_plan) plans[a.recommended_plan] = (plans[a.recommended_plan] ?? 0) + 1;

  const lines = [`The 24 hours to ${eastern(now, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} Eastern.`, '', 'AUDITS'];
  if (!audits.length) lines.push('No audits were requested.');
  else {
    lines.push(`Requested: ${audits.length} (${personal} personal, ${audits.length - personal} business)`);
    // The promise is 5 minutes (9 Dec 2026); 10 minutes is the outer limit.
    const over5 = waits.filter((ms) => ms > 5 * 60000).length;
    const late = waits.filter((ms) => ms > 10 * 60000).length;
    const speed = !over5 ? ', all within 5 min' : `, ${over5} over 5 min${late ? ` (${late} over 10 min)` : ''}`;
    lines.push(`Delivered: ${delivered.length}${waits.length ? `. Time to the customer: median ${minutes(median(waits))} min, slowest ${minutes(Math.max(...waits))} min${speed}` : ''}`);
    if (pending.length) lines.push(`Not delivered yet: ${pending.length} (${pending.map((a) => `${String(a.submission_id).slice(0, 8)}, requested ${eastern(a.created_at, { hour: 'numeric', minute: '2-digit' })}`).join('; ')})`);
    if (scores.length) lines.push(`Reputation scores: ${Math.min(...scores)} to ${Math.max(...scores)} (median ${median(scores)})`);
    if (Object.keys(plans).length) lines.push(`Plans recommended: ${Object.entries(plans).sort((a, b) => b[1] - a[1]).map(([p, n]) => `${p} ${n}`).join(', ')}`);
  }
  if (corrected.length) lines.push(`Corrected reports sent: ${corrected.length}`);
  const notices = events.filter((e) => e.source === 'scanner' && ['free_scan_identity_none', 'free_scan_held_notice'].includes(e.type));
  const none = notices.filter((e) => e.type === 'free_scan_identity_none').length;
  const held = notices.filter((e) => e.type === 'free_scan_held_notice').length;
  if (none) lines.push(`"None of these are me" answers: ${none}`);
  if (held) lines.push(`Held (a minor, or the owner's own name): ${held}`);

  // ---- Scanner
  const errors = events.filter((e) => e.source === 'scanner' && SCANNER_ERROR_LABELS[e.type]);
  const check = [...events].reverse().find((e) => e.source === 'scanner' && (e.type === 'free_scan_canary_ok' || e.type === 'free_scan_canary'));
  lines.push('', 'SCANNER');
  if (!errors.length) lines.push('No errors.');
  else {
    const byType = {};
    for (const e of errors) byType[e.type] = (byType[e.type] ?? 0) + 1;
    lines.push(`Errors (each was emailed when it happened): ${Object.entries(byType).map(([t, n]) => `${SCANNER_ERROR_LABELS[t]} ${n}`).join(', ')}`);
  }
  // Daily check: every failed check of the last run, in plain words (not emailed on its own).
  const failedChecks = events.filter((e) => e.source === 'scanner' && e.type === 'free_scan_canary' && (!check || check.type === 'free_scan_canary') && Date.parse(e.received_at) >= Date.parse(check?.received_at ?? 0) - 30 * 60000);
  lines.push(check
    ? (check.type === 'free_scan_canary_ok' ? 'Daily check: passed.' : `Daily check: FAILED: ${failedChecks.map((e) => e.payload?.reason).filter(Boolean).join('; ') || 'see the scanner'}. Customers' own audits raise their own alert if they go wrong.`)
    : 'Daily check: no result in the last 24 hours. It may not have run: look at the scanner.');

  // ---- Purchases and billing
  const ops = events.filter((e) => e.source === 'ops');
  const purchases = ops.filter((e) => e.type === 'purchase');
  const billing = ops.filter((e) => ['payment_failed', 'refund', 'dispute', 'cancellation'].includes(e.type));
  lines.push('', 'PURCHASES');
  if (!purchases.length) lines.push('None.');
  else {
    for (const p of purchases) lines.push(`${p.payload?.plan || 'Unknown plan'} ${money(p.payload?.amount_cents)}${p.payload?.email ? `, ${p.payload.email}` : ''}${p.payload?.renewal ? ' (renewal)' : ''}${p.payload?.setup_fee ? ' (setup fee)' : ''}`);
    const newPlans = purchases.filter((p) => !p.payload?.renewal && !p.payload?.setup_fee).length;
    if (purchases.length > newPlans) lines.push(`New plans: ${newPlans}; renewals and setup fees: ${purchases.length - newPlans}`);
    const total = purchases.reduce((sum, p) => sum + (Number(p.payload?.amount_cents) || 0), 0);
    lines.push(`Total: ${money(total)}`);
  }
  const postbacks = events.filter((e) => e.source === 'affiliate' && e.type === 'postback');
  if (postbacks.length) {
    const failedBacks = postbacks.filter((e) => e.payload?.status === 'failed').length;
    lines.push(`Affiliate sales (Glitchy): ${postbacks.length}${failedBacks ? `, ${failedBacks} postback${failedBacks === 1 ? '' : 's'} FAILED (retrying; check Glitchy)` : ', reported to Glitchy'}`);
  }
  const localChecks = events.filter((e) => e.source === 'lead' && e.type === 'visibility_check');
  if (localChecks.length) lines.push(`Local visibility check requests: ${localChecks.length} (${localChecks.map((e) => e.payload?.business).filter(Boolean).join(', ')})`);
  const affiliateLeads = events.filter((e) => e.source === 'affiliate' && e.type === 'lead').length;
  if (affiliateLeads) lines.push(`Audits from affiliate links: ${affiliateLeads}`);
  const label = { payment_failed: 'Payment failed', refund: 'Refund', dispute: 'DISPUTE', cancellation: 'Cancellation scheduled' };
  const where = (b) => (b.payload?.provider === 'commas' ? 'Commas' : 'Whop');
  for (const b of billing) lines.push(`${b.type === 'dispute' ? `DISPUTE${b.payload?.status ? ` ${b.payload.status}` : ''} (respond in ${where(b)}${b.payload?.due_by ? ` by ${eastern(b.payload.due_by, { month: 'short', day: 'numeric' })}` : ''})` : label[b.type]}: ${b.payload?.plan || 'unknown plan'}${b.payload?.amount_cents != null ? ` ${money(b.payload.amount_cents)}` : ''}${b.payload?.email ? `, ${b.payload.email}` : ''}`);
  if (s.paymentProvider === 'commas' && !env.COMMAS_WEBHOOK_CONNECTED && !env.COMMAS_WEBHOOK_SECRET) lines.push('Note: Commas purchases are not recorded yet, so they are not counted here. Check Commas until it is connected.');

  // ---- Calls
  lines.push('', 'CALLS BOOKED');
  lines.push(bookings.length ? bookings.map((b) => `${eastern(b.starts_at || b.created_at, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}${b.status && b.status !== 'booked' ? ` (${b.status})` : ''}`).join('\n') : 'None.');
  if (!env.CALENDLY_WEBHOOK_CONNECTED) lines.push('Note: Calendly bookings are not recorded yet, so they are not counted here. Check Calendly until it is connected.');

  // ---- Price test (lib/experiments.mjs): running result since it started.
  const priceTest = await priceTestLines(db).catch((e) => [`Could not read the price test: ${e.message}`]);
  if (priceTest.length) lines.push('', 'PRICE TEST', ...priceTest);

  const counts = { audits: audits.length, delivered: delivered.length, pending: pending.length, errors: errors.length, purchases: purchases.length, calls: bookings.length };
  const day = eastern(now, { weekday: 'short', month: 'short', day: 'numeric' });
  const flag = errors.length || (check && check.type === 'free_scan_canary') || billing.some((b) => b.type === 'dispute') ? ' (needs a look)' : '';
  const subject = `Morning report, ${day}: ${plural(audits.length, 'audit')}, ${plural(purchases.length, 'purchase')}, ${plural(bookings.length, 'call')}${flag}`;
  return { subject, lines, counts };
}

/** Inngest cron step: build and send the report to the team address. */
export async function morningReport({ step }, deps) {
  const now = new Date();
  const report = await step.run('build', () => buildMorningReport({ db: deps.db, now, env: deps.env }));
  return step.run('send', () => sendAlert({
    env: deps.env, fetchImpl: deps.fetchImpl, idempotencyKey: `morning-report-${now.toISOString().slice(0, 10)}`,
    subject: report.subject, lines: report.lines,
  }));
}
