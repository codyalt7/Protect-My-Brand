// Vercel function: POST /api/scan-check, the scanner's test receiver (dry run).
// Signed with SCAN_CHECK_SECRET. Saves nothing and sends nothing; see lib/flows/scan-check.mjs.
// Add ?render=1 to get the rendered report and email back in the response.

import { handleScanCheck } from '../lib/flows/scan-check.mjs';

export async function POST(request) {
  const rawBody = await request.text();
  if (rawBody.length > 4_000_000) return Response.json({ error: 'too large' }, { status: 413 });
  const headers = Object.fromEntries(request.headers);
  const render = new URL(request.url).searchParams.get('render') === '1';
  try {
    const { status, body } = await handleScanCheck({ rawBody, headers, render });
    return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('scan-check', e);
    return Response.json({ error: 'temporary failure' }, { status: 500 });
  }
}

export function GET() {
  return new Response('Method not allowed', { status: 405 });
}
