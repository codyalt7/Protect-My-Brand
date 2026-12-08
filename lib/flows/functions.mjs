// The flows, as Inngest functions (docs/flows.md). Each handler is a plain
// function of ({ event, step }, deps) so tests can run it with a fake step.
//
//   pmb/lead.created         -> lead follow-ups on day 1, 3 and 7
//   pmb/report.ready         -> report email, then follow-ups on day 2 and 5
//   pmb/purchase.completed   -> alert, welcome email, Protect offer on day 3
//   pmb/payment.failed       -> card-update email and alert
//   pmb/payment.refunded, pmb/payment.disputed, pmb/membership.canceling -> alert
//   pmb/identity.requested   -> "Which one is you?" email, reminder on day 2, team alert on day 5
//   pmb/identity.answered    -> optional push to the scanner; team alert on "none of these"
//
// Follow-ups stop when the same email buys, books, unsubscribes, or gets a report
// from our own report flow (phase 3).

import { logForReport, morningReport } from './morning-report.mjs';
import { firePostback } from './affiliate.mjs';
import { Inngest } from 'inngest';
import { supabase } from '../supabase-rest.mjs';
import { sendEmail, sendAlert, sendRendered } from './email.mjs';
import { settings, whopPlans } from './settings.mjs';
import * as M from './messages.mjs';
import { identityFlow, identityAnswered } from './identity.mjs';
import { ga4Event } from './ga4.mjs';
import { scanWatch } from './scanner-watch.mjs';
import { reconcileCommas } from './commas-reconcile.mjs';

export const inngest = new Inngest({ id: 'protect-my-brand' });

const RENEWALS = new Set(['subscription_cycle', 'subscription_update']);
const money = (cents) => (cents == null ? '' : `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`);

function defaultDeps() {
  return { db: supabase(), env: process.env, fetchImpl: fetch };
}

// ---------- Handlers ----------

export async function leadFollowUp({ event, step }, deps = defaultDeps()) {
  const d = event.data;
  // Staging audits (the vercel.app test address routes to the staging scanner) are tests:
  // they can never be delivered, so they get no follow-up emails.
  if (d.environment && d.environment !== 'production') return { skipped: 'not production' };
  const s = settings(deps.env);
  const view = { first: d.first, subject: d.subject, auditType: d.auditType };
  const sent = {};
  for (const [wait, make, key] of [['1d', M.leadDay1, 'd1'], ['2d', M.leadDay3, 'd3'], ['4d', M.leadDay7, 'd7']]) {
    await step.sleep(`wait-${key}`, wait);
    sent[key] = await step.run(`send-${key}`, () => sendEmail({
      env: deps.env, db: deps.db, fetchImpl: deps.fetchImpl, to: d.email, msg: make(view, s), kind: `lead_${key}`,
      personId: d.person_id, auditId: d.audit_id, marketing: true, idempotencyKey: `${event.id || d.submission_id}-${key}`,
    }));
  }
  return sent;
}

export async function purchaseOnboarding({ event, step }, deps = defaultDeps()) {
  const d = event.data;
  const s = settings(deps.env);
  const renewal = RENEWALS.has(d.billing_reason);
  const ctx = await step.run('load-customer', async () => {
    const person = d.person_id ? await deps.db.selectOne('people', { id: d.person_id }, 'id,email,first_name') : null;
    const order = d.order_id ? await deps.db.selectOne('orders', { id: d.order_id }, 'amount_cents') : null;
    return { first: person?.first_name ?? '', email: d.email || person?.email || '', amount: order?.amount_cents ?? null };
  });
  if (renewal) return { renewal: true };

  // GA4 purchase, tied to the visit that requested the audit (when we know it).
  await step.run('ga4-purchase', async () => {
    let submissionId = d.report_id || null;
    if (!submissionId && d.person_id) {
      const latest = await deps.db.selectOne('audits', { person_id: d.person_id }, 'submission_id').catch(() => null);
      submissionId = latest?.submission_id ?? null;
    }
    return ga4Event({ env: deps.env, fetchImpl: deps.fetchImpl, db: deps.db, submissionId, name: 'purchase', params: {
      transaction_id: String(d.whop_payment_id || d.payment_id || d.order_id || event.id), currency: 'USD',
      value: ctx.amount != null ? ctx.amount / 100 : 0, items: [{ item_name: d.plan_name || 'Plan' }],
    } });
  });

  // Affiliate partner (Glitchy): one postback for a new purchase by someone who came
  // through a partner link. Retried by Inngest if Glitchy doesn't answer.
  const affiliate = await step.run('affiliate-postback', () => firePostback({
    db: deps.db, env: deps.env, fetchImpl: deps.fetchImpl,
    paymentId: d.whop_payment_id || d.payment_id || d.order_id || event.id, email: ctx.email, amountCents: ctx.amount, plan: d.plan_name || null,
  }));
  // Purchases go in the morning report, not a real-time email (Cody, 2 Dec 2026).
  if (!d.logged_by_webhook) await step.run('log-for-morning-report', () => logForReport(deps.db, {
    id: `ops-purchase-${event.id}`, type: 'purchase',
    payload: { plan: d.plan_name || null, amount_cents: ctx.amount ?? null, email: ctx.email || null, report_id: d.report_id || null, whop_payment_id: d.whop_payment_id || null, affiliate: affiliate?.sent ? 'glitchy' : null },
  }));
  const welcome = await step.run('send-welcome', () => sendEmail({
    env: deps.env, db: deps.db, fetchImpl: deps.fetchImpl, to: ctx.email, msg: M.welcome({ first: ctx.first, plan: d.plan_name || 'your plan' }, s),
    kind: 'onboarding', personId: d.person_id, marketing: false, idempotencyKey: `${event.id}-welcome`,
  }));

  // Protect add-on, three days later, for plans that offer it.
  // Whether to offer it is decided now; the plan details and checkout link are read
  // again when the email goes out, 3 days later. (3 Dec 2026: a link saved at purchase
  // time went out after checkout had moved from Whop's sandbox to Commas.)
  const eligible = await step.run('protect-offer-details', async () => {
    const res = await deps.fetchImpl(s.plansUrl);
    if (!res.ok) return null;
    const { plans, protect_add_on: addOn } = await res.json();
    const bought = plans.find((p) => p.name === d.plan_name);
    return bought?.offers_protect && addOn ? { addOn } : null;
  });
  if (!eligible) return { welcome, protectOffer: 'not offered' };
  await step.sleep('wait-protect-offer', '3d');
  const offer = await step.run('protect-offer-link', async () => {
    const res = await deps.fetchImpl(s.plansUrl);
    if (!res.ok) return null;
    const { plans, protect_add_on: addOn } = await res.json();
    const protect = plans.find((p) => p.name === addOn);
    const checkoutUrl = liveCheckout(deps.env, s.paymentProvider === 'whop' ? whopPlans(d.whop_env || s.whopEnv)[addOn]?.purchase_url : protect?.checkout_url);
    if (!protect || !checkoutUrl) return null;
    return { protect: { name: protect.name, price: protect.price, per: protect.per, scope: protect.scope, cancellation: protect.cancellation }, checkoutUrl };
  });
  if (!offer) return { welcome, protectOffer: 'no live checkout link when it was due' };
  const hasProtect = await step.run('check-protect', async () => {
    if (!d.person_id) return false;
    const m = await deps.db.selectOne('memberships', { person_id: d.person_id, plan_name: offer.protect.name }, 'id,status');
    return Boolean(m && m.status !== 'canceled');
  });
  if (hasProtect) return { welcome, protectOffer: 'already has Protect' };
  const sentOffer = await step.run('send-protect-offer', () => sendEmail({
    env: deps.env, db: deps.db, fetchImpl: deps.fetchImpl, to: ctx.email,
    msg: M.protectOffer({ first: ctx.first, plan: d.plan_name, protect: offer.protect, checkoutUrl: offer.checkoutUrl }, s),
    kind: 'protect_offer', personId: d.person_id, marketing: true, idempotencyKey: `${event.id}-protect`,
  }));
  return { welcome, protectOffer: sentOffer };
}

export async function paymentFailed({ event, step }, deps = defaultDeps()) {
  const d = event.data;
  const s = settings(deps.env);
  const first = await step.run('load-customer', async () => (d.person_id ? (await deps.db.selectOne('people', { id: d.person_id }, 'first_name'))?.first_name ?? '' : ''));
  const email = await step.run('send-recovery', () => sendEmail({
    env: deps.env, db: deps.db, fetchImpl: deps.fetchImpl, to: d.email, msg: M.paymentFailed({ first, plan: d.plan_name, recoveryUrl: d.recovery_url }, s),
    kind: 'recovery', personId: d.person_id, marketing: false, idempotencyKey: `${event.id}-recovery`,
  }));
  const logged = await step.run('log-for-morning-report', () => logForReport(deps.db, {
    id: `ops-payment-failed-${event.id}`, type: 'payment_failed',
    payload: { plan: d.plan_name || null, email: d.email || null, whop_payment_id: d.whop_payment_id || null, recovery_link_sent: Boolean(d.recovery_url) },
  }));
  return { email, logged };
}

export async function billingAlert({ event, step }, deps = defaultDeps()) {
  const d = event.data;
  const what = { 'pmb/payment.refunded': 'Refund issued', 'pmb/payment.disputed': 'Payment disputed', 'pmb/membership.canceling': 'Cancellation scheduled' }[event.name] || event.name;
  const info = await step.run('load-details', async () => {
    if (d.whop_payment_id) {
      const o = await deps.db.selectOne('orders', { whop_payment_id: d.whop_payment_id }, 'plan_name,amount_cents,person_id');
      const p = o?.person_id ? await deps.db.selectOne('people', { id: o.person_id }, 'email') : null;
      return { plan: o?.plan_name, amount: o?.amount_cents, email: p?.email };
    }
    const m = d.whop_membership_id ? await deps.db.selectOne('memberships', { whop_membership_id: d.whop_membership_id }, 'plan_name,renews_at,person_id') : null;
    const p = (m?.person_id || d.person_id) ? await deps.db.selectOne('people', { id: m?.person_id || d.person_id }, 'email') : null;
    return { plan: m?.plan_name, until: m?.renews_at, email: p?.email };
  });
  const type = { 'pmb/payment.refunded': 'refund', 'pmb/payment.disputed': 'dispute', 'pmb/membership.canceling': 'cancellation' }[event.name] || 'billing';
  void what;
  return step.run('log-for-morning-report', () => logForReport(deps.db, {
    id: `ops-${type}-${event.id}`, type,
    payload: { plan: info.plan || null, amount_cents: info.amount ?? null, email: info.email || null, until: info.until || null },
  }));
}

// A checkout link is only emailed when it can take real money: never a sandbox
// link from production (3 Dec 2026: a Whop sandbox link reached a real inbox).
export function liveCheckout(env, url) {
  if (!url || !/^https:\/\//.test(url)) return null;
  if ((env?.VERCEL_ENV === 'production') && /(^|\.)sandbox\./i.test(new URL(url).hostname)) return null;
  return url;
}

// The plan's checkout link as the site lists it right now (plans.json), for emails
// sent days after they were scheduled. Falls back to the link saved at the time.
async function currentCheckout(deps, s, planName, saved) {
  if (!planName) return saved ?? null;
  try {
    const res = await deps.fetchImpl(s.plansUrl);
    if (res.ok) {
      const { plans } = await res.json();
      const p = (plans || []).find((x) => x.name === planName);
      const url = s.paymentProvider === 'whop' ? whopPlans(s.whopEnv)[planName]?.purchase_url : p?.checkout_url;
      if (url) return liveCheckout(deps.env, url);
    }
  } catch { /* fall back */ }
  return saved ?? null;
}

export async function reportDelivery({ event, step }, deps = defaultDeps()) {
  const d = event.data;
  const s = settings(deps.env);
  const sent = await step.run('send-report', async () => {
    const base = `audits/${d.audit_id}`;
    const html = await deps.db.getObject('reports', `${base}/email.html`);
    const text = await deps.db.getObject('reports', `${base}/email.txt`);
    if (!html) throw new Error(`report email missing for audit ${d.audit_id}`);
    return sendRendered({ env: deps.env, db: deps.db, fetchImpl: deps.fetchImpl, to: d.email, subject: d.email_subject, html, text: text ?? '',
      kind: 'report', personId: d.person_id, auditId: d.audit_id, idempotencyKey: `${event.id || d.report_id}-report` });
  });
  if (!sent.sent) return { sent };
  await step.run('mark-sent', () => deps.db.update('reports', { audit_id: d.audit_id }, { sent_at: new Date().toISOString() }));
  await step.run('ga4-report-sent', () => ga4Event({ env: deps.env, fetchImpl: deps.fetchImpl, db: deps.db, submissionId: d.report_id, name: 'pmb_report_sent',
    params: { plan: d.plan || '', audit_type: d.auditType || '' } }));
  // Stops the "audit requested" follow-ups: the report-based ones take over.
  await step.sendEvent('report-sent', { name: 'pmb/report.sent', data: { email: d.email, audit_id: d.audit_id, report_id: d.report_id } });
  const view = { first: d.first, subject: d.subject, reportUrl: d.report_url, plan: d.plan, planPrice: d.plan_price, checkoutUrl: liveCheckout(deps.env, d.plan_checkout_url) };
  await step.sleep('wait-d2', '2d');
  const d2 = await step.run('send-d2', () => sendEmail({ env: deps.env, db: deps.db, fetchImpl: deps.fetchImpl, to: d.email, msg: M.reportDay2(view, s),
    kind: 'report_d2', personId: d.person_id, auditId: d.audit_id, marketing: true, idempotencyKey: `${event.id || d.report_id}-d2` }));
  await step.sleep('wait-d5', '3d');
  const d5 = await step.run('send-d5', async () => sendEmail({ env: deps.env, db: deps.db, fetchImpl: deps.fetchImpl, to: d.email, msg: M.reportDay5({ ...view, checkoutUrl: await currentCheckout(deps, s, d.plan, view.checkoutUrl) }, s),
    kind: 'report_d5', personId: d.person_id, auditId: d.audit_id, marketing: true, idempotencyKey: `${event.id || d.report_id}-d5` }));
  return { sent, d2, d5 };
}

// A corrected report replaces one already sent: one email with the new files,
// no follow-ups (the first report's follow-ups keep running).
export async function reportCorrection({ event, step }, deps = defaultDeps()) {
  const d = event.data;
  return step.run('send-corrected-report', async () => {
    const base = `audits/${d.audit_id}`;
    const html = await deps.db.getObject('reports', `${base}/email.html`);
    const text = await deps.db.getObject('reports', `${base}/email.txt`);
    if (!html) throw new Error(`report email missing for audit ${d.audit_id}`);
    return sendRendered({ env: deps.env, db: deps.db, fetchImpl: deps.fetchImpl, to: d.email, subject: d.email_subject, html, text: text ?? '',
      kind: 'report_corrected', personId: d.person_id, auditId: d.audit_id, idempotencyKey: `${event.id || d.report_id}-corrected` });
  });
}

// ---------- Inngest functions ----------

const sameEmail = 'async.data.email == event.data.email';

export const functions = [
  inngest.createFunction({
    id: 'lead-follow-up', name: 'Audit requested: follow-ups',
    triggers: [{ event: 'pmb/lead.created' }],
    cancelOn: ['pmb/purchase.completed', 'pmb/booking.created', 'pmb/person.unsubscribed', 'pmb/report.sent'].map((e) => ({ event: e, if: sameEmail })),
  }, (ctx) => leadFollowUp(ctx)),
  inngest.createFunction({
    id: 'report-delivery', name: 'Report: email, then follow-ups',
    triggers: [{ event: 'pmb/report.ready' }],
    cancelOn: ['pmb/purchase.completed', 'pmb/booking.created', 'pmb/person.unsubscribed'].map((e) => ({ event: e, if: sameEmail })),
  }, (ctx) => reportDelivery(ctx)),
  inngest.createFunction({
    id: 'report-correction', name: 'Report: corrected copy',
    triggers: [{ event: 'pmb/report.corrected' }],
    cancelOn: [{ event: 'pmb/person.unsubscribed', if: sameEmail }],
  }, (ctx) => reportCorrection(ctx)),
  inngest.createFunction({
    id: 'purchase-onboarding', name: 'Purchase: welcome and Protect offer',
    triggers: [{ event: 'pmb/purchase.completed' }],
    cancelOn: [{ event: 'pmb/person.unsubscribed', if: sameEmail }],
  }, (ctx) => purchaseOnboarding(ctx)),
  inngest.createFunction({ id: 'payment-failed', name: 'Payment failed: card update', triggers: [{ event: 'pmb/payment.failed' }] }, (ctx) => paymentFailed(ctx)),
  inngest.createFunction({ id: 'morning-report', name: 'Morning report to the team (7 AM Eastern)', triggers: [{ cron: 'TZ=America/New_York 0 7 * * *' }] },
    (ctx) => morningReport(ctx, defaultDeps())),
  inngest.createFunction({
    id: 'billing-alerts', name: 'Refunds, disputes and cancellations: morning report',
    triggers: [{ event: 'pmb/payment.refunded' }, { event: 'pmb/payment.disputed' }, { event: 'pmb/membership.canceling' }],
  }, (ctx) => billingAlert(ctx)),
  inngest.createFunction({
    id: 'scan-watch', name: 'Scanner watch: alert if an audit is not delivered',
    triggers: [{ event: 'pmb/lead.created' }],
  }, (ctx) => scanWatch(ctx, defaultDeps())),
  inngest.createFunction({ id: 'identity-check', name: 'Which one is you?: question and reminder', triggers: [{ event: 'pmb/identity.requested' }] },
    (ctx) => identityFlow(ctx, defaultDeps())),
  inngest.createFunction({ id: 'identity-answered', name: 'Which one is you?: answer', triggers: [{ event: 'pmb/identity.answered' }] },
    (ctx) => identityAnswered(ctx, defaultDeps())),
  inngest.createFunction({ id: 'commas-reconcile', name: 'Purchase cross-check: Commas payments vs orders (hourly)', triggers: [{ cron: 'TZ=America/New_York 17 * * * *' }] },
    ({ step }) => step.run('compare', () => {
      const deps = defaultDeps();
      return reconcileCommas({ ...deps, alert: (a) => sendAlert({ env: deps.env, fetchImpl: deps.fetchImpl, ...a }) });
    })),
];
