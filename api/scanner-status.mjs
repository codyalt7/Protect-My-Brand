// Vercel function: GET /api/scanner-status. Is the scanner up, and where are recent
// audits? Needs "Authorization: Bearer <SCAN_CHECK_SECRET>". Returns submission ids
// (first 8 characters) and statuses only: no names, emails or findings.
// See lib/flows/scanner-watch.mjs.

import { timingSafeEqual } from 'node:crypto';
import { scannerOverview } from '../lib/flows/scanner-watch.mjs';
import { supabase } from '../lib/supabase-rest.mjs';

function authorized(request) {
  const secret = process.env.SCAN_CHECK_SECRET || '';
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!secret || !given) return false;
  const a = Buffer.from(secret); const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request) {
  if (!authorized(request)) return Response.json({ error: 'unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  try {
    const limit = Math.min(25, Math.max(1, Number(new URL(request.url).searchParams.get('limit')) || 10));
    const body = await scannerOverview({ db: supabase(), limit });
    return Response.json(body, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('scanner-status', e);
    return Response.json({ error: 'temporary failure' }, { status: 500 });
  }
}
