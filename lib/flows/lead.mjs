// Audit requested ("we got their info"). The site posts a copy of the scan request
// here after the scanner accepts it. We store it only once the scanner confirms the
// scan session is real, so a forged post can't put someone on our email list.

import { saveClientId } from './ga4.mjs';
import { saveScanSession } from './scanner-watch.mjs';
import { recordAffiliateLead } from './affiliate.mjs';
import { recordExperimentLead } from './experiments.mjs';

const SCANNER = {
  production: 'https://fabulous-comfort-production-e923.up.railway.app',
  staging: 'https://fabulous-comfort-staging.up.railway.app',
};
// The scanner only answers requests from its allowed site origins (PMB_PUBLIC_ORIGINS),
// so the check says which of our sites the request came from.
const SITE_ORIGINS = {
  production: ['https://www.protectmybrand.com', 'https://protectmybrand.com'],
  staging: ['https://protect-my-brand-v2.vercel.app', 'https://pmb-v2-staging.vercel.app'],
};
const EMAIL = /^[^@\s]{1,64}@[^@\s]{1,190}\.[a-z]{2,}$/i;
const BUSINESS_MARKER = /(^|\s)(llc|l\.l\.c\.|inc\.?|corp\.?|co\.|ltd\.?|llp|pllc|company|group|agency|studios?|clinic|dental|roofing|plumbing|realty|consulting|solutions|services|marketing|holdings|ventures|partners|my|the|of|and|for|your|our|&)(\s|$)|\d/i;
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** First name for a personal audit, matching the site's own rule (scanner.js reportFirstName).
 * A business name ("Protect My Brand", "Acme LLC") gets no first name: no "Hi Protect,". */
export function firstNameFor(subject, auditType) {
  if (auditType === 'business' || BUSINESS_MARKER.test(subject)) return '';
  const name = (subject.split(/\s+/)[0] || '').replace(/^[.,!?:;]+|[.,!?:;]+$/g, '');
  return /^[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'’-]{0,39}$/.test(name) ? name : '';
}

/**
 * @param {{ body: object, db: object, send: Function, fetchImpl?: Function }} input
 * @returns {Promise<{ status: number, body: object }>}
 */
export async function handleLead({ body, db, send, fetchImpl = fetch, origin = '' }) {
  const email = str(body?.email, 254).toLowerCase();
  const subject = str(body?.subject, 200);
  const submissionId = str(body?.submission_id, 100);
  const auditType = body?.audit_type === 'business' ? 'business' : 'personal';
  const environment = body?.environment === 'staging' ? 'staging' : body?.environment === 'production' ? 'production' : null;
  const token = str(body?.scan_session_token, 2000);
  if (!EMAIL.test(email) || !subject || !submissionId || !environment) return { status: 400, body: { error: 'invalid' } };
  if (!token) return { status: 202, body: { ok: true, stored: false, reason: 'no-scan-session' } };

  // Confirm with the scanner that this scan session exists (the same check the site's dashboard uses).
  let verified = false;
  let scanStatus = null;
  try {
    const siteOrigin = SITE_ORIGINS[environment].includes(origin) ? origin : SITE_ORIGINS[environment][0];
    const res = await fetchImpl(`${SCANNER[environment]}/public/free-scan/session`, { headers: { accept: 'application/json', authorization: `Bearer ${token}`, origin: siteOrigin } });
    if (res.ok) {
      const p = await res.json().catch(() => ({}));
      const scanEmail = String(p?.scan?.email ?? p?.email ?? '').toLowerCase();
      verified = p?.session_authorized === true && (!scanEmail || scanEmail === email);
      scanStatus = typeof p?.scan?.status === 'string' ? p.scan.status : null;
    }
  } catch { verified = false; }
  if (!verified) return { status: 401, body: { error: 'scan session not confirmed' } };

  const first = firstNameFor(subject, auditType);
  const person = await db.upsert('people', { email, ...(first ? { first_name: first } : {}) }, 'email');
  const audit = await db.upsert('audits', { submission_id: submissionId, person_id: person?.id ?? null, subject_name: subject, audit_type: auditType, status: 'requested' }, 'submission_id');
  // GA client ID (only present when the visitor allowed analytics): lets later server-side
  // GA4 events (report sent, purchase) join the same visit. See ga4.mjs.
  await saveClientId(db, submissionId, body?.ga_client_id).catch(() => false);
  // Scanner watch (scanner-watch.mjs): keep the session token so we can ask the scanner
  // where this audit is if the report doesn't reach the customer in time.
  await saveScanSession(db, { submissionId, token, environment, status: scanStatus }).catch(() => false);
  // Affiliate partner link values (sub1-sub4), if the visitor came from one: a
  // purchase by this email later pays that partner (affiliate.mjs).
  await recordAffiliateLead(db, { email, submissionId, affiliate: body?.affiliate }).catch(() => false);
  // Price test: which version of the ad lander this visitor saw (lib/experiments.mjs).
  await recordExperimentLead(db, { email, submissionId, priceTest: body?.price_test }).catch(() => false);
  await send('pmb/lead.created', {
    email, first, subject, auditType, environment,
    person_id: person?.id ?? null, audit_id: audit?.id ?? null, submission_id: submissionId,
    concerns: Array.isArray(body?.concerns) ? body.concerns.slice(0, 10).map((c) => str(c, 80)) : [],
  }, undefined, `lead-${submissionId}`);
  return { status: 202, body: { ok: true, stored: true } };
}
