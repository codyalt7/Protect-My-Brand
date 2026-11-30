// Vercel function: /api/inngest. Inngest calls this to run the flows in
// lib/flows/functions.mjs. Env: INNGEST_SIGNING_KEY (set by the Inngest Vercel
// integration or by hand), plus the email and database settings the flows use.

import { serve } from 'inngest/edge';
import { inngest, functions } from '../lib/flows/functions.mjs';

const handler = serve({ client: inngest, functions });

export const GET = handler;
export const POST = handler;
export const PUT = handler;
