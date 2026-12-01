// Vercel function: GET /api/capacity. Repair spots left this month, counted automatically
// (lib/flows/capacity.mjs). Public: numbers only. Cached for a minute.

import { liveCapacity } from '../lib/flows/capacity.mjs';
import { supabase } from '../lib/supabase-rest.mjs';
import { capacityFor, monthKey } from '../lib/capacity-config.mjs';

export async function GET() {
  let c;
  try { c = await liveCapacity(supabase()); } catch { c = capacityFor(monthKey()); }
  return Response.json(c, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' } });
}
