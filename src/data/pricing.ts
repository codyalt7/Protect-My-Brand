/**
 * Proposed price ladder (Comparison & Pricing Handoff §04–05). APPROVAL REQUIRED.
 *
 * A plan is shown publicly only when ALL of these hold:
 *  - DECISIONS.showPrices is on (master switch), and
 *  - the plan is `approved: true` (Cody), and its release gate is met, and
 *  - it states setup, monthly, billing cadence, minimum term, cancellation and
 *    scope (no "TBD" fields), and
 *  - it is not a future software plan (`future: true` never shows).
 * Until then every page says "quoted after your audit". The live $498 per 29
 * days plan is a prior benchmark only; existing customers and checkout are not
 * changed by anything here.
 */
import { DECISIONS } from '../config/site';

export type Plan = {
  service: 'repair' | 'build' | 'protect' | 'private' | 'enterprise' | 'crisis';
  name: string;
  setup: string;
  monthly: string;
  /** e.g. "Billed monthly". TBD until checkout is confirmed. */
  cadence: string;
  minimumTerm: string;
  cancellation: string;
  scope: string;
  releaseGate: string;
  approved: boolean;
  future?: boolean;
  /** Private Client, Enterprise, Crisis: shown as "custom proposal", never a ladder. */
  custom?: boolean;
};

const TBD = 'TBD';
const REPAIR_GATE = 'Confirm labor, content costs, exclusions and realistic timelines';
const BUILD_GATE = 'Confirm eligibility, deliverable quantities and setup capacity';
const PROTECT_GATE = 'Confirm frequency, sources, SLA and escalation';
const PRIVATE_GATE = 'Confirm security, access, contracts and staffing';
const CRISIS_GATE = 'Confirm availability, escalation and legal review';

export const PLANS: Plan[] = [
  { service: 'repair', name: 'Repair Core', setup: '$0 (proposed)', monthly: '$2,250', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Verified harmful findings, removal eligibility, suppression, progress reporting', releaseGate: REPAIR_GATE, approved: false },
  { service: 'repair', name: 'Repair Plus', setup: '$0 (proposed)', monthly: '$3,750', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Repair Core with wider terms and assets', releaseGate: REPAIR_GATE, approved: false },
  { service: 'repair', name: 'Repair Intensive', setup: '$0 (proposed)', monthly: '$5,625', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Repair Plus with tighter review cadence', releaseGate: REPAIR_GATE, approved: false },
  { service: 'repair', name: 'Repair Private', setup: 'Custom', monthly: '$7,500+', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Heavier or multi-name cases; quoted in writing', releaseGate: REPAIR_GATE, approved: false },
  { service: 'build', name: 'Build Starter', setup: '$1,500', monthly: '$497', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Eligible Business Profile setup or cleanup, core directories, branded search, profiles, review strategy, monthly report', releaseGate: BUILD_GATE, approved: false },
  { service: 'build', name: 'Build Pro', setup: '$3,500', monthly: '$997', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Starter plus broader content, outreach, schema and AI checks', releaseGate: BUILD_GATE, approved: false },
  { service: 'build', name: 'Build Authority', setup: '$7,500', monthly: '$1,997', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Pro plus broader authority and entity work', releaseGate: BUILD_GATE, approved: false },
  { service: 'protect', name: 'Protect Managed', setup: TBD, monthly: '$497', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Monitoring, alerts and human review', releaseGate: PROTECT_GATE, approved: false },
  { service: 'protect', name: 'Protect Plus', setup: TBD, monthly: '$997', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'More terms and reviews, monthly scorecard', releaseGate: PROTECT_GATE, approved: false },
  { service: 'protect', name: 'Protect Executive', setup: TBD, monthly: '$1,497', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Higher-frequency checks, named scorecard', releaseGate: PROTECT_GATE, approved: false },
  { service: 'protect', name: 'Protect Digital', setup: TBD, monthly: '$49', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Automated monitoring (software)', releaseGate: 'Software built and cost-validated', approved: false, future: true },
  { service: 'protect', name: 'Protect Personal', setup: TBD, monthly: '$99', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Expanded personal monitoring (software)', releaseGate: 'Software built and cost-validated', approved: false, future: true },
  { service: 'protect', name: 'Protect Business', setup: TBD, monthly: '$199', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Business, reviews and search monitoring (software)', releaseGate: 'Software built and cost-validated', approved: false, future: true },
  { service: 'private', name: 'Private Client', setup: 'Custom', monthly: '$2,500+', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Scoped personal advisory', releaseGate: PRIVATE_GATE, approved: false, custom: true },
  { service: 'private', name: 'Private Client Executive', setup: 'Custom', monthly: '$5,000+', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Expanded executive work', releaseGate: PRIVATE_GATE, approved: false, custom: true },
  { service: 'private', name: 'Family Office', setup: 'Custom', monthly: '$10,000+', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Custom authorized coverage', releaseGate: PRIVATE_GATE, approved: false, custom: true },
  { service: 'enterprise', name: 'Enterprise Intelligence', setup: 'Custom', monthly: '$5,000+', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Scoped intelligence', releaseGate: PRIVATE_GATE, approved: false, custom: true },
  { service: 'enterprise', name: 'Enterprise Managed', setup: 'Custom', monthly: '$10,000+', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Managed execution', releaseGate: PRIVATE_GATE, approved: false, custom: true },
  { service: 'enterprise', name: 'Enterprise Strategic', setup: 'Custom', monthly: '$20,000+', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Custom engagement', releaseGate: PRIVATE_GATE, approved: false, custom: true },
  { service: 'crisis', name: 'Crisis', setup: 'From $10,000 per project (complex $20,000–$30,000+)', monthly: '$6,000–$15,000+ if needed', cadence: TBD, minimumTerm: TBD, cancellation: TBD, scope: 'Urgent assessment and scoped response', releaseGate: CRISIS_GATE, approved: false, custom: true },
];

const complete = (p: Plan) => [p.setup, p.monthly, p.cadence, p.minimumTerm, p.cancellation, p.scope].every((f) => f && f !== TBD);

/** Plans that may appear publicly right now. */
export function publicPlans(service?: Plan['service']): Plan[] {
  if (!DECISIONS.showPrices) return [];
  return PLANS.filter((p) => (!service || p.service === service) && p.approved && !p.future && complete(p));
}

/** Why a plan is not public yet (for docs and the build log). */
export function planBlockers(p: Plan): string[] {
  const out: string[] = [];
  if (!DECISIONS.showPrices) out.push('prices switched off');
  if (!p.approved) out.push('awaiting approval');
  if (p.future) out.push('future software plan');
  for (const [k, val] of Object.entries({ setup: p.setup, cadence: p.cadence, minimumTerm: p.minimumTerm, cancellation: p.cancellation })) if (!val || val === TBD) out.push(`${k} TBD`);
  out.push(`gate: ${p.releaseGate}`);
  return out;
}

/** Year-one values (12 monthly payments + setup), for internal reference. */
export const BUILD_YEAR_ONE = { starter: '$7,464', pro: '$15,464', authority: '$31,464' } as const;

export const PRICE_FALLBACK = 'We quote after your audit. Your free audit includes the figure for your case. Plans are month to month.';
