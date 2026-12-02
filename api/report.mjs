// Vercel function: GET /api/report?t=<token>. Shows a private report. The token
// is signed for one audit, so the link can't be changed to open someone else's.

import { readReportToken, linkSecret } from '../lib/flows/report.mjs';
import { supabase } from '../lib/supabase-rest.mjs';
import { ga4Event } from '../lib/flows/ga4.mjs';
import { withScreenLayout } from '../report-kit/screen.mjs';

const headers = { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' };

export async function GET(request) {
  const id = readReportToken(new URL(request.url).searchParams.get('t') || '', linkSecret(process.env));
  if (!id) return new Response('<!doctype html><meta charset="utf-8"><title>Link not valid</title><p style="font-family:sans-serif">This report link isn\'t valid. Reply to your report email and we\'ll send a new one.</p>', { status: 404, headers });
  try {
    const db = supabase();
    const html = await db.getObject('reports', `audits/${id}/report.html`);
    if (!html) return new Response('<!doctype html><meta charset="utf-8"><title>Not found</title><p style="font-family:sans-serif">This report is no longer available. Reply to your report email and we\'ll help.</p>', { status: 404, headers });
    // GA4: report opened (bounded, so a slow analytics call never delays the report much).
    const audit = await db.selectOne('audits', { id }, 'submission_id').catch(() => null);
    if (audit?.submission_id) await Promise.race([ga4Event({ db, submissionId: audit.submission_id, name: 'pmb_report_viewed' }), new Promise((r) => setTimeout(r, 1500))]);
    // Reports stored before the screen layout existed get it here (margins, type size, phone layout).
    return new Response(withScreenLayout(html), { status: 200, headers });
  } catch (e) {
    console.error('report', e);
    return new Response('<!doctype html><meta charset="utf-8"><p style="font-family:sans-serif">Something went wrong. Please try again.</p>', { status: 500, headers });
  }
}
