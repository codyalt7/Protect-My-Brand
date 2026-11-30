// Settings shared by the server-side flows (Vercel functions and Inngest).
// Brand facts come from report-kit/config.json; anything that differs per
// deployment comes from environment variables.

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const BRAND = require('../../report-kit/config.json');

export function settings(env = process.env) {
  const site = (env.SITE_URL || BRAND.site).replace(/\/$/, '');
  return {
    brand: BRAND,
    site,
    siteHost: new URL(BRAND.site).host,
    // Served by this site, so the logo works on the preview host now and on the live domain after launch.
    logo: `${site}/brand/pmb-logo-email.png`,
    // Sent from the mail. subdomain so the scanner's own Resend setup on the root domain is untouched.
    from: env.EMAIL_FROM || 'Protect My Brand <pmb@mail.protectmybrand.com>',
    replyTo: env.EMAIL_REPLY_TO || BRAND.email,
    alertTo: (env.ALERT_EMAIL || '').split(',').map((s) => s.trim()).filter(Boolean),
    bookingUrl: env.BOOKING_URL || BRAND.booking_url || '',
    physicalAddress: env.PHYSICAL_ADDRESS ?? BRAND.physical_address ?? '', // an explicit empty value means "none"
    advisor: BRAND.advisor_name,
    pricingUrl: `${site}/pricing`,
    plansUrl: `${site}/plans.json`,
    // Checkout provider (30 Nov 2026: back to Commas). With Commas, checkout links come from the
    // site's plan list (src/data/pricing.ts checkoutUrl); the Whop setup stays in place, switched off.
    paymentProvider: env.PAYMENT_PROVIDER === 'whop' ? 'whop' : 'commas',
    whopEnv: env.WHOP_ENVIRONMENT === 'production' ? 'production' : 'sandbox',
  };
}

/** Whop plan IDs and checkout links recorded by `npm run whop:sync`. */
export function whopPlans(whopEnv) {
  try { return require(`../../whop/plans.${whopEnv}.json`).plans ?? {}; } catch { return {}; }
}
