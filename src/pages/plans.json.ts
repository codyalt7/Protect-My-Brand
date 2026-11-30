import type { APIRoute } from 'astro';
import { publicPlans, PROTECT_ADD_ON } from '../data/pricing';
import { DECISIONS } from '../config/site';

/**
 * Machine-readable list of the plans published on /pricing, for the audit
 * report kit (report-kit/render.mjs). One source of truth: the report and
 * email show the same prices, terms and Whop checkout links as the site.
 * Only public information; noindex via vercel.json.
 */
export const GET: APIRoute = () => {
  const names = new Set(publicPlans().map((p) => p.name));
  const plans = publicPlans().map((p) => ({
    name: p.name,
    service: p.service,
    price: p.price,
    per: p.per,
    setup: p.setup,
    cadence: p.cadence,
    minimum_term: p.minimumTerm,
    cancellation: p.cancellation,
    scope: p.scope,
    best_for: p.bestFor ?? '',
    purchase: p.apply ? 'apply' : p.quoted ? 'quote' : 'checkout',
    checkout_url: DECISIONS.checkoutLive && !p.apply && !p.quoted && p.checkoutUrl && /^https:\/\//.test(p.checkoutUrl) ? p.checkoutUrl : '',
    checkout_url_with_setup: DECISIONS.checkoutLive && p.checkoutUrlWithSetup && /^https:\/\//.test(p.checkoutUrlWithSetup) ? p.checkoutUrlWithSetup : '',
    upgrade_to: p.upgradeTo && names.has(p.upgradeTo) ? p.upgradeTo : '',
    offers_protect: !!p.offersProtect && names.has(PROTECT_ADD_ON),
    bundle_checkout_url: DECISIONS.checkoutLive && p.offersProtect && p.bundleCheckoutUrl && /^https:\/\//.test(p.bundleCheckoutUrl) ? p.bundleCheckoutUrl : '',
  }));
  return new Response(`${JSON.stringify({ updated: new Date().toISOString().slice(0, 10), protect_add_on: PROTECT_ADD_ON, plans }, null, 2)}\n`, {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
