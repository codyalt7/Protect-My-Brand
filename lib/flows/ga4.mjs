// Server-side events to Google Analytics 4 (Measurement Protocol): what happens after
// the visitor leaves the site, so GA4 shows the whole path from ad to sale.
//
//   pmb_report_sent        the report email went out
//   pmb_report_viewed      the private report link was opened
//   pmb_identity_answered  they answered "Which one is you?"
//   purchase               a paid plan (value, currency, plan)
//
// Each event is tied to the visit through the GA client ID the browser had when the
// audit was requested (the _ga cookie, which exists only when the visitor allowed
// analytics). No client ID, no event. Never sends names, emails or report content.
//
// Env: GA4_MEASUREMENT_ID (G-...) and GA4_API_SECRET (GA4 Admin -> Data streams ->
// Measurement Protocol API secrets). Without both, everything here is a no-op.

import { createHash } from 'node:crypto';

const BUCKET = 'reports';
const CLIENT_ID = /^\d{5,20}\.\d{5,20}$/;
export const analyticsKey = (submissionId) => createHash('sha256').update(`ga:${submissionId}`).digest('hex').slice(0, 32);
const pathFor = (submissionId) => `analytics/${analyticsKey(submissionId)}.json`;

/** Saves the visitor's GA client ID next to the audit request. Ignores anything malformed. */
export async function saveClientId(db, submissionId, clientId) {
  const id = String(clientId ?? '').trim();
  if (!submissionId || !CLIENT_ID.test(id)) return false;
  await db.putObject(BUCKET, pathFor(submissionId), JSON.stringify({ client_id: id, saved_at: new Date().toISOString() }), 'application/json');
  return true;
}

async function clientIdFor(db, submissionId) {
  if (!submissionId) return null;
  const raw = await db.getObject(BUCKET, pathFor(submissionId)).catch(() => null);
  if (!raw) return null;
  try { const id = JSON.parse(raw).client_id; return CLIENT_ID.test(id) ? id : null; } catch { return null; }
}

/** Sends one event. Never throws: analytics must not break a flow. */
export async function ga4Event({ env = process.env, fetchImpl = fetch, db, submissionId, name, params = {} }) {
  try {
    if (!env.GA4_MEASUREMENT_ID || !env.GA4_API_SECRET) return { skipped: 'ga4-not-configured' };
    const clientId = await clientIdFor(db, submissionId);
    if (!clientId) return { skipped: 'no-client-id' };
    const url = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(env.GA4_MEASUREMENT_ID)}&api_secret=${encodeURIComponent(env.GA4_API_SECRET)}`;
    const body = {
      client_id: clientId,
      // The ID only exists when the visitor allowed analytics and advertising measurement (one choice on this site).
      consent: { ad_user_data: 'GRANTED', ad_personalization: 'GRANTED' },
      events: [{ name, params: { ...params, engagement_time_msec: 1 } }],
    };
    const res = await fetchImpl(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { sent: res.status };
  } catch (e) {
    console.error('ga4', name, e?.message);
    return { skipped: 'error' };
  }
}
