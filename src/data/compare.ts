/**
 * Comparison data (Comparison & Pricing Handoff §01–03; Final Handoff §10).
 *
 * Two datasets:
 *  1. SERVICE_FOCUS: the homepage module. ProtectMyBrand vs service
 *     CATEGORIES ("Traditional ORM focus", "Local SEO focus"), not named firms
 *     and not a claim that anyone lacks a capability. Rows that are not
 *     ready are hidden rather than implying availability.
 *  2. PROVIDERS: the dedicated /compare page. Every claim is stored with
 *     provider, feature, status, source URL, checked date, scope, and approval
 *     status. A provider row is published only if ALL its claims are verified,
 *     approved, and checked within the review window. Unverified rows remain
 *     unpublished. Unknown never means absent.
 *
 * Review quarterly and on any pricing change (REVIEW_DAYS).
 * Live verification log: docs/research/competitor-selection.md.
 */
import { DECISIONS } from '../config/site';
import { publicPlans } from './pricing';

export const REVIEW_DAYS = 90; // quarterly

// ---------------------------------------------------------------------------
// 1. Homepage service-focus module
// ---------------------------------------------------------------------------
export type Tone = 'core' | 'partial' | 'varies';
export type FocusRow = {
  label: string;
  icon: string;
  pmb: { text: string; desc: string; href?: string };
  orm: { text: string; tone: Tone };
  local: { text: string; tone: Tone };
  /** Publish only validated service scope. False rows are hidden. */
  ready: boolean;
  gate?: string;
};

export const SERVICE_FOCUS: FocusRow[] = [
  {
    label: 'Actual search findings',
    icon: 'search',
    pmb: { text: 'Free audit', desc: 'Your real results, verified as you', href: '/free-scan' },
    orm: { text: 'Search reputation', tone: 'partial' },
    local: { text: 'Search visibility', tone: 'partial' },
    ready: true, // existing scanner: actual articles, URLs, verification
  },
  {
    label: 'Negative article strategy',
    icon: 'repair',
    pmb: { text: 'Repair', desc: 'Remove what qualifies, and work to push down the rest', href: '/services/reputation-repair' },
    orm: { text: 'Core focus', tone: 'core' },
    local: { text: 'Varies', tone: 'varies' },
    ready: true,
  },
  {
    label: 'Digital presence development',
    icon: 'build',
    pmb: { text: 'Build', desc: 'Establish accurate visibility when little or none exists', href: '/services/build-visibility' },
    orm: { text: 'Varies', tone: 'varies' },
    local: { text: 'Core focus', tone: 'core' },
    ready: true, // Build service page is approved scope; expanded Build stays gated
  },
  {
    label: 'Ongoing reputation monitoring',
    icon: 'protect',
    pmb: { text: 'Protect', desc: 'Monitor and verify changes', href: '/services/reputation-monitoring' },
    orm: { text: 'Often offered', tone: 'partial' },
    local: { text: 'Often reviews and listings', tone: 'partial' },
    ready: true, // managed Protect; software tiers are future
  },
  {
    label: 'Personal and business strategy',
    icon: 'people',
    pmb: { text: 'Both', desc: 'Individuals and businesses', href: '/individuals' },
    orm: { text: 'Varies by provider', tone: 'varies' },
    local: { text: 'Typically business', tone: 'partial' },
    ready: true, // services for both; combined audits are NOT implied
  },
  {
    label: 'AI search intelligence',
    icon: 'search',
    pmb: { text: 'Planned', desc: '' },
    orm: { text: 'Varies', tone: 'varies' },
    local: { text: 'Varies', tone: 'varies' },
    ready: false,
    gate: 'Backend B7 (AI capture) validated and released',
  },
];

export const readyFocusRows = () => SERVICE_FOCUS.filter((row) => row.ready);

// ---------------------------------------------------------------------------
// 2. /compare provider table
// ---------------------------------------------------------------------------
export type Claim = {
  feature: 'focus' | 'price' | 'intake' | 'terms';
  text: string;
  scope?: string;
  source: string;
  checked: string; // YYYY-MM-DD, live check
  status: 'verified' | 'unverified';
  approved: boolean; // approved for publication
  note?: string; // internal only, never rendered
};

export type Provider = {
  key: string;
  name: string;
  category: string;
  /** Section on /compare: our row, reputation firms, or local/review software. */
  group: 'pmb' | 'firms' | 'software';
  claims: Claim[];
};

const LIVE = '2026-12-02'; // every row re-checked on the live pages
const v = (feature: Claim['feature'], text: string, source: string, scope?: string): Claim =>
  ({ feature, text, scope, source, checked: LIVE, status: 'verified', approved: true });

const PMB_SITE = 'https://www.protectmybrand.com';

/** PMB's price claim follows approved, released plans only (src/data/pricing.ts). */
function pmbPrice(): Claim {
  const repair = publicPlans('repair').find((p) => !p.custom);
  return repair
    ? v('price', `From ${repair.price} ${repair.per === '/mo' ? 'a month' : repair.per}`, `${PMB_SITE}/pricing`, `${repair.name}; ${/no setup/i.test(repair.setup) ? 'no setup fee' : repair.setup.toLowerCase()}. Scopes differ between providers`)
    : v('price', 'Quoted after your audit', `${PMB_SITE}/free-scan`, 'In writing, before you pay');
}

export const PROVIDERS: Provider[] = [
  {
    key: 'pmb',
    group: 'pmb',
    name: 'ProtectMyBrand',
    category: 'Reputation intelligence',
    claims: [
      v('focus', 'Personal and business reputation, presence, and monitoring', `${PMB_SITE}/`),
      pmbPrice(),
      v('intake', 'Free audit of actual search results', `${PMB_SITE}/free-scan`, 'Private report by email; no sales call required'),
      v('terms', 'No contract; cancel by email anytime', `${PMB_SITE}/legal/terms`, 'No notice period and no final invoice; billing stops at the end of the current period'),
    ],
  },
  {
    key: 'pros',
    group: 'firms',
    name: 'Reputation Pros',
    category: 'Traditional ORM',
    claims: [
      v('focus', 'Repair, suppression, crisis, and AI reputation', 'https://reputationpros.com/', 'Individuals and businesses'),
      v('price', '$3,000/mo', 'https://reputationpros.com/pricing/', 'Foundation plan, 2 search terms; month to month'),
      v('intake', 'Free 30-minute assessment', 'https://reputationpros.com/', 'Consultation; a free audit is also offered'),
      v('terms', 'Month to month, with 30 days’ written notice', 'https://reputationpros.com/terms-of-service/', 'Then one full, non-prorated final invoice; fees are non-refundable (terms §13–14)'),
    ],
  },
  {
    key: 'x',
    group: 'firms',
    name: 'Reputation X',
    category: 'Traditional ORM',
    claims: [
      v('focus', 'Search repair, executive and brand reputation, AI', 'https://www.reputationx.com/'),
      v('price', 'From $3,000/mo', 'https://www.reputationx.com/pricing', 'Targeted Suppression; described as a sample investment'),
      v('intake', 'Free assessment', 'https://www.reputationx.com/', 'Plus a free 1–100 RepuScore tool'),
      v('terms', 'No long-term contract; 30 days’ notice by default', 'https://www.reputationx.com/terms-of-service', 'Outstanding fees are due on termination; the statement of work governs (terms §14)'),
    ],
  },
  {
    key: 'rd',
    group: 'firms',
    name: 'ReputationDefender',
    category: 'Traditional ORM and privacy',
    claims: [
      v('focus', 'Personal reputation, executive, business, privacy', 'https://www.reputationdefender.com/'),
      v('price', 'Not listed on its site', 'https://www.reputationdefender.com/solutions', 'Free consultation'),
      v('intake', 'Free instant Report Card', 'https://www.reputationdefender.com/report-card', 'AI-graded; based on a name, not a person'),
      v('terms', 'Standard engagements run 12 months', 'https://www.reputationdefender.com/vip-services', 'From its VIP services page'),
    ],
  },
  {
    key: 'netrep',
    group: 'firms',
    name: 'NetReputation',
    category: 'Traditional ORM',
    claims: [
      v('focus', 'Personal and business reputation, removal, AI visibility', 'https://www.netreputation.com/'),
      v('price', 'Not listed on its site', 'https://www.netreputation.com/', 'Free consultation'),
      v('intake', 'Free consultation', 'https://www.netreputation.com/', 'By phone or form'),
      v('terms', 'Payments are non-cancelable and non-refundable', 'https://www.netreputation.com/terms-of-service/', 'Per its terms of service; term length is not published'),
    ],
  },
  {
    key: 'brightlocal',
    group: 'software',
    name: 'BrightLocal',
    category: 'Local SEO software',
    claims: [
      v('focus', 'Local SEO, listings, and reviews', 'https://www.brightlocal.com/pricing/'),
      v('price', '$31/mo billed annually', 'https://www.brightlocal.com/pricing/', 'Track plan, 1 location; $41/mo billed monthly'),
      v('intake', 'Software free trial', 'https://www.brightlocal.com/pricing/', 'Managed services also offered'),
      v('terms', 'No minimum term stated', 'https://www.brightlocal.com/pricing/', 'Software; 14-day free trial, monthly or annual billing'),
    ],
  },
  {
    key: 'repcom',
    group: 'software',
    name: 'Reputation.com',
    category: 'Enterprise review software',
    claims: [
      v('focus', 'Reviews, listings, and reputation analytics for multi-location brands', 'https://reputation.com/'),
      v('price', '$80/location/mo', 'https://reputation.com/pricing/', 'Rep Core plan'),
      v('intake', 'Demo or talk to sales', 'https://reputation.com/pricing/'),
      v('terms', 'Contract terms not published', 'https://reputation.com/pricing/', 'Software; terms set with sales'),
    ],
  },
];

export const FEATURES: { key: Claim['feature']; label: string }[] = [
  { key: 'focus', label: 'Publicly described focus' },
  { key: 'price', label: 'Published starting price' },
  { key: 'intake', label: 'Audit or first step' },
  { key: 'terms', label: 'Contract and cancelling' },
];

const ageDays = (date: string, today: Date) => (today.getTime() - new Date(`${date}T12:00:00Z`).getTime()) / 86_400_000;

/** Why a claim may not be published (empty = publishable). */
export function claimProblems(claim: Claim | undefined, today = new Date()): string[] {
  if (!claim) return ['missing'];
  const p: string[] = [];
  if (claim.status !== 'verified') p.push('unverified');
  if (!claim.approved) p.push('not approved');
  if (!claim.source || !claim.checked) p.push('no source or date');
  if (claim.checked && ageDays(claim.checked, today) > REVIEW_DAYS) p.push(`older than ${REVIEW_DAYS} days`);
  return p;
}

/** Problems for a provider row; any problem keeps the row unpublished. */
export function providerProblems(provider: Provider, today = new Date()): string[] {
  return FEATURES.flatMap(({ key }) =>
    claimProblems(provider.claims.find((c) => c.feature === key), today).map((problem) => `${provider.name} / ${key}: ${problem}`),
  );
}

export const publishedProviders = (today = new Date()) => PROVIDERS.filter((p) => providerProblems(p, today).length === 0);
export const hiddenProviders = (today = new Date()) => PROVIDERS.filter((p) => providerProblems(p, today).length > 0);

/** /compare may go live only with ProtectMyBrand plus at least two verified providers. */
export function compareReady(today = new Date()): { ok: boolean; reason?: string } {
  const live = publishedProviders(today);
  if (!live.some((p) => p.key === 'pmb')) return { ok: false, reason: 'ProtectMyBrand row is not publishable' };
  if (live.length < 3) return { ok: false, reason: 'fewer than two verified competitor rows' };
  return { ok: true };
}

/**
 * /compare is live only while DECISIONS.publishCompare is on AND compareReady()
 * holds on the build date. This never fails the build: when claims pass the
 * REVIEW_DAYS limit, /compare quietly unpublishes (noindex, out of the footer,
 * sitemap and homepage link) until someone re-verifies and updates the dates.
 */
export const compareLive = (today = new Date()) => DECISIONS.publishCompare && compareReady(today).ok;

export const lastChecked = () => PROVIDERS.flatMap((p) => p.claims.map((c) => c.checked)).sort().at(-1) ?? '';

export const prettyDate = (iso: string) =>
  iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
