/**
 * Price ladder (Comparison & Pricing Handoff §04–05).
 *
 * APPROVED by Cody, 29 Nov 2026: "keep the intro $498" and "the ladder pricing
 * is good for now". Published: Repair (Intro + Core/Plus/Intensive/Private),
 * Build, Protect Managed tiers, Crisis (custom). Still NOT public:
 *  - Private Client and Enterprise: release gate (security, access, contracts,
 *    staffing) not yet confirmed.
 *  - Protect Digital / Personal / Business: future software, not built.
 *
 * A plan is shown only when DECISIONS.showPrices is on, the plan is approved,
 * it is not future software, and setup, price, cadence, minimum term,
 * cancellation and scope are all stated. Checkout runs on Commas again (30 Nov 2026;
 * the Whop setup is kept but switched off) and is NOT changed by this file:
 * Commas checkout links: new products created through the Commas API on 3 Dec 2026,
 * because Commas cannot edit a product's price or billing. Each was read back and
 * matches this file (checkout is live since 2 Dec 2026):
 * - Billing: every 30 days for every recurring plan (Commas bills in days; 30 is its
 *   "monthly"). The 30 Nov products billed every 28 days, with Intro at $498 and
 *   higher Build setups; they had no buyers and are no longer linked.
 * - Repair Intro $497/mo, no setup.
 * - Build setups: Starter none, Pro $1,000, Authority $2,500, charged on the first payment.
 * - Protect: no setup. Owner + Business from $4,497/mo, quoted after both audits (no link).
 */
import { DECISIONS } from '../config/site';

export type Plan = {
  service: 'local' | 'repair' | 'build' | 'protect' | 'owner' | 'private' | 'enterprise' | 'crisis';
  name: string;
  /** Headline price, e.g. "$2,500". */
  price: string;
  /** What the price is per, e.g. "/mo" or "one-time setup". */
  per: string;
  setup: string;
  cadence: string;
  minimumTerm: string;
  cancellation: string;
  scope: string;
  releaseGate: string;
  approved: boolean;
  future?: boolean;
  /** Shown as a custom proposal (Crisis, Private Client, Enterprise). */
  custom?: boolean;
  /** Who the plan suits, in plain words (shown on /pricing). */
  bestFor?: string;
  /** The entry plan; highlighted. */
  intro?: boolean;
  /**
   * Sold by application only: apply, consult call, written proposal. Never
   * gets a checkout button; the CTA is DECISIONS.applyUrl (see applyHref).
   */
  apply?: boolean;
  /**
   * Priced per case (a figure set after the audits or a call). No generic
   * checkout link: the audit report may carry a case-specific checkout link.
   */
  quoted?: boolean;
  /** The next tier offered as an upgrade wherever this plan is recommended (audit report, email). */
  upgradeTo?: string;
  /** Offer Protect Managed as an add-on ("protection moving forward") with this plan. */
  offersProtect?: boolean;
  /** Repair Intro only: Whop checkout link that includes the page-one setup fee (plan rules R8b). */
  checkoutUrlWithSetup?: string;
  /** Optional Whop checkout link that buys this plan and Protect Managed together in one checkout. */
  bundleCheckoutUrl?: string;
  /**
   * Optional Whop checkout link for this plan (checkout runs on Whop,
   * not on this site). When set, the plan card on /pricing shows a
   * "Start this plan" button, and audit reports and emails that recommend
   * this plan get a checkout button (via /plans.json). Fixed-price plans only.
   */
  checkoutUrl?: string;
};

const TBD = 'TBD';
// Billing cycle (Cody, 2 Dec 2026): every recurring plan bills monthly, which Commas
// does as every 30 days (the Commas products are set up that way since 3 Dec 2026).
export const CYCLE = '/mo';
const RECURRING = 'Billed monthly (every 30 days)';
const NO_MIN = 'No minimum term';
const CANCEL = 'Cancel anytime';
const REPAIR_GATE = 'Confirm labor, content costs, exclusions and realistic timelines';
const BUILD_GATE = 'Confirm eligibility, deliverable quantities and setup capacity';
const PROTECT_GATE = 'Confirm frequency, sources, SLA and escalation';
const PRIVATE_GATE = 'Confirm security, access, contracts and staffing';
const CRISIS_GATE = 'Confirm availability, escalation and legal review';

export const PLANS: Plan[] = [
  // Local Business (Cody, 3 Dec 2026): lower-ticket offers for local businesses, on /local.
  // Commas products created 3 Dec 2026 (one-time $649; $299 every 30 days), read back to match.
  { service: 'local', name: 'Get Found on Google + AI', checkoutUrl: 'https://commas.com/checkout/jlN2zxlxQR5Fz6', bestFor: 'Local businesses whose listings are missing, unverified or incomplete', price: '$649', per: 'one-time', setup: 'One payment, no monthly fee', cadence: 'Paid once', minimumTerm: 'No ongoing commitment', cancellation: 'Nothing to cancel', scope: 'Google Business Profile claim, verification, setup and optimization; Bing Places and Apple Business Connect listings; website readiness for AI search (OAI-SearchBot access and structured data); claiming your ChatGPT listing through OpenAI Business Hub, where ChatGPT already lists the business', releaseGate: 'Live offer', approved: true },
  { service: 'local', name: 'Review & Reputation Management', checkoutUrl: 'https://commas.com/checkout/lnNOJtQvvddTBaexZ', bestFor: 'Local businesses that want every review answered and more good ones', price: '$299', per: CYCLE, setup: 'No setup fee', cadence: RECURRING, minimumTerm: 'Month to month', cancellation: CANCEL, scope: 'Replies to every Google review within 48 hours, in your voice; review-request campaigns to happy customers; a monthly report with rating, review count, new reviews and flags; a path to full reputation repair (Repair Intro from $497/mo) for serious issues', releaseGate: 'Live offer', approved: true },
  // Repair. Intro (Cody, 2 Dec 2026): $497 a month, no setup; for lighter cases (page-one harm is Core).
  { service: 'repair', name: 'Repair Intro', checkoutUrl: 'https://commas.com/checkout/mogwADOs8q0rgr8', bestFor: 'Getting started, and lighter cases', price: '$497', per: CYCLE, setup: 'No setup fee', cadence: RECURRING, minimumTerm: NO_MIN, cancellation: CANCEL, scope: 'Ongoing monitoring of your name, new positive results on page one, social and profile cleanup, a plan for harmful results, proof of every move with links', releaseGate: 'Live plan', approved: true, upgradeTo: 'Repair Core', offersProtect: true, intro: true },
  { service: 'repair', name: 'Repair Core', checkoutUrl: 'https://commas.com/checkout/npjZDbm5CNdyhqt', bestFor: 'Harmful results on page one', price: '$2,500', per: CYCLE, setup: 'No setup fee', cadence: RECURRING, minimumTerm: NO_MIN, cancellation: CANCEL, scope: 'Verified harmful findings, removal eligibility, suppression, progress reporting', releaseGate: REPAIR_GATE, approved: true, upgradeTo: 'Repair Plus', offersProtect: true },
  { service: 'repair', name: 'Repair Plus', checkoutUrl: 'https://commas.com/checkout/p0lgrvN1gc5SX', bestFor: 'Problems across several searches', price: '$3,750', per: CYCLE, setup: 'No setup fee', cadence: RECURRING, minimumTerm: NO_MIN, cancellation: CANCEL, scope: 'Core, with wider search terms and more assets', releaseGate: REPAIR_GATE, approved: true, upgradeTo: 'Repair Intensive', offersProtect: true },
  { service: 'repair', name: 'Repair Intensive', checkoutUrl: 'https://commas.com/checkout/qvmYRYB3InXdvivJ', bestFor: 'Heavier cases that need closer review', price: '$5,625', per: CYCLE, setup: 'No setup fee', cadence: RECURRING, minimumTerm: NO_MIN, cancellation: CANCEL, scope: 'Plus, with a tighter review cadence', releaseGate: REPAIR_GATE, approved: true, upgradeTo: 'Repair Private', offersProtect: true },
  // Top tier (Cody, 29 Nov 2026): one-time setup of $7,500–$25,000, then a
  // monthly fee set by the severity of the case. By application and consult call.
  { service: 'repair', name: 'Repair Private', price: '$7,500–$25,000', per: 'one-time setup', setup: 'Then a monthly fee, set by the severity of the case, in your written proposal', cadence: 'Setup billed once, then monthly', quoted: true, minimumTerm: NO_MIN, cancellation: CANCEL, scope: 'High-profile, heavier or multi-name cases. Scope, setup and the recurring fee are set in a written proposal after your consult call.', releaseGate: REPAIR_GATE, approved: true, apply: true },
  // Build
  { service: 'build', name: 'Build Starter', checkoutUrl: 'https://commas.com/checkout/wBvmmoKIVSPwAfs8', bestFor: 'A business or person with little or no presence', price: '$497', per: CYCLE, setup: 'No setup fee', cadence: RECURRING, minimumTerm: NO_MIN, cancellation: CANCEL, scope: 'Business Profile setup or cleanup when eligible, core directories, branded search, profiles, review strategy, monthly report', releaseGate: BUILD_GATE, approved: true, upgradeTo: 'Build Pro', offersProtect: true },
  { service: 'build', name: 'Build Pro', checkoutUrl: 'https://commas.com/checkout/06PgGVrMEQyAJd', bestFor: 'Growing businesses and creators who need more reach', price: '$997', per: CYCLE, setup: '$1,000 setup', cadence: RECURRING, minimumTerm: NO_MIN, cancellation: CANCEL, scope: 'Starter, plus broader content, outreach, schema and AI-answer checks', releaseGate: BUILD_GATE, approved: true, upgradeTo: 'Build Authority', offersProtect: true },
  { service: 'build', name: 'Build Authority', checkoutUrl: 'https://commas.com/checkout/jlNqY9gMotWrBiPCm', bestFor: 'Established brands and public figures building authority', price: '$1,997', per: CYCLE, setup: '$2,500 setup', cadence: RECURRING, minimumTerm: NO_MIN, cancellation: CANCEL, scope: 'Pro, plus broader authority and entity work', releaseGate: BUILD_GATE, approved: true, offersProtect: true },
  // Protect (managed). No setup fee (Cody, 2 Dec 2026).
  { service: 'protect', name: 'Protect Managed', checkoutUrl: 'https://commas.com/checkout/kmNZrWPKH3ewJpSu9', bestFor: 'One person or one business', price: '$497', per: CYCLE, setup: 'No setup fee', cadence: RECURRING, minimumTerm: NO_MIN, cancellation: CANCEL, scope: 'Monitoring, alerts and human review for one name or brand', releaseGate: PROTECT_GATE, approved: true, upgradeTo: 'Protect Plus' },
  { service: 'protect', name: 'Protect Plus', checkoutUrl: 'https://commas.com/checkout/mogQEz689njT9T3A', bestFor: 'More search terms or reviews to watch', price: '$997', per: CYCLE, setup: 'No setup fee', cadence: RECURRING, minimumTerm: NO_MIN, cancellation: CANCEL, scope: 'More terms and reviews, monthly scorecard', releaseGate: PROTECT_GATE, approved: true, upgradeTo: 'Protect Executive' },
  { service: 'protect', name: 'Protect Executive', checkoutUrl: 'https://commas.com/checkout/npjrYTXNyXherh', bestFor: 'Executives and public figures who need a closer watch', price: '$1,497', per: CYCLE, setup: 'No setup fee', cadence: RECURRING, minimumTerm: NO_MIN, cancellation: CANCEL, scope: 'Higher-frequency checks and a named monthly scorecard', releaseGate: PROTECT_GATE, approved: true },
  // Owner + Business (Cody, 2 Dec 2026): Repair + Protect for the owner's name and the
  // business name, from $4,497 a month (two Core-level cases); heavier cases quoted after both audits.
  { service: 'owner', name: 'Owner + Business', bestFor: 'Business owners whose own name and business name both need work', price: 'From $4,497', per: CYCLE, setup: 'No setup fee; heavier cases are quoted after both audits', cadence: RECURRING, minimumTerm: NO_MIN, cancellation: CANCEL, scope: 'Cleanup and monitoring for two names, yours and your business: verified harmful findings, removal eligibility and suppression, plus monitoring, alerts and human review. Separate findings for each name.', releaseGate: REPAIR_GATE, approved: true, upgradeTo: 'Repair Private', quoted: true },
  // Future software (never shown until built)
  { service: 'protect', name: 'Protect Digital', price: '$49', per: '/mo', setup: TBD, cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Automated monitoring (software)', releaseGate: 'Software built and cost-validated', approved: false, future: true },
  { service: 'protect', name: 'Protect Personal', price: '$99', per: '/mo', setup: TBD, cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Expanded personal monitoring (software)', releaseGate: 'Software built and cost-validated', approved: false, future: true },
  { service: 'protect', name: 'Protect Business', price: '$199', per: '/mo', setup: TBD, cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Business, reviews and search monitoring (software)', releaseGate: 'Software built and cost-validated', approved: false, future: true },
  // Private Client and Enterprise: priced, but held until the release gate is met.
  { service: 'private', name: 'Private Client', price: '$2,500+', per: '/mo', setup: 'Custom', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Scoped personal advisory', releaseGate: PRIVATE_GATE, approved: false, custom: true },
  { service: 'private', name: 'Private Client Executive', price: '$5,000+', per: '/mo', setup: 'Custom', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Expanded executive work', releaseGate: PRIVATE_GATE, approved: false, custom: true },
  { service: 'private', name: 'Family Office', price: '$10,000+', per: '/mo', setup: 'Custom', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Custom authorized coverage', releaseGate: PRIVATE_GATE, approved: false, custom: true },
  { service: 'enterprise', name: 'Enterprise Intelligence', price: '$5,000+', per: '/mo', setup: 'Custom', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Scoped intelligence', releaseGate: PRIVATE_GATE, approved: false, custom: true },
  { service: 'enterprise', name: 'Enterprise Managed', price: '$10,000+', per: '/mo', setup: 'Custom', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Managed execution', releaseGate: PRIVATE_GATE, approved: false, custom: true },
  { service: 'enterprise', name: 'Enterprise Strategic', price: '$20,000+', per: '/mo', setup: 'Custom', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Custom engagement', releaseGate: PRIVATE_GATE, approved: false, custom: true },
  // Crisis: custom proposal.
  { service: 'crisis', name: 'Crisis', bestFor: 'An urgent issue that is spreading now', price: 'From $10,000', per: 'per project', setup: 'Complex projects $20,000–$30,000+', cadence: 'Ongoing work, if needed, billed monthly at $6,000–$15,000+', minimumTerm: 'Scoped per project', cancellation: 'Ongoing work: cancel anytime', scope: 'Urgent assessment and scoped response; legal questions go to counsel', releaseGate: CRISIS_GATE, approved: true, offersProtect: true, quoted: true, custom: true },
];

const complete = (p: Plan) => [p.price, p.setup, p.cadence, p.minimumTerm, p.cancellation, p.scope].every((f) => f && f !== TBD);

/** The add-on offered as "protection moving forward" with Repair, Build and Crisis plans. */
export const PROTECT_ADD_ON = 'Protect Managed';

/** Plans that may appear publicly right now. */
/** "$497 a month, with no setup fee" or "$997 a month, plus a $1,000 setup fee": price and setup in one sentence, never apart (no drip pricing). */
export function priceSentence(p: Plan): string {
  const period = p.per === '/mo' ? ' a month' : ` ${p.per}`;
  if (/^no setup/i.test(p.setup)) return `${p.price}${period}, with no setup fee`;
  const fee = p.setup.match(/^(\$[\d,]+)\s*setup$/i);
  return `${p.price}${period}, plus ${fee ? `a ${fee[1]} setup fee` : p.setup.charAt(0).toLowerCase() + p.setup.slice(1)}`;
}

export function publicPlans(service?: Plan['service']): Plan[] {
  if (!DECISIONS.showPrices) return [];
  return PLANS.filter((p) => (!service || p.service === service) && p.approved && !p.future && complete(p));
}

/** Why a plan is not public (for docs and the build log). */
export function planBlockers(p: Plan): string[] {
  const out: string[] = [];
  if (!DECISIONS.showPrices) out.push('prices switched off');
  if (!p.approved) out.push('awaiting approval / release gate');
  if (p.future) out.push('future software plan');
  for (const [k, val] of Object.entries({ setup: p.setup, cadence: p.cadence, minimumTerm: p.minimumTerm, cancellation: p.cancellation })) if (!val || val === TBD) out.push(`${k} TBD`);
  return out;
}

export const BUILD_YEAR_ONE = { starter: '$7,464', pro: '$15,464', authority: '$31,464' } as const;

export const PRICE_FALLBACK = 'We quote after your audit. Your free audit includes the figure for your case. There is no long-term contract.';
