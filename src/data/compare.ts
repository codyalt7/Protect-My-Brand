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
import { publicPlans } from './pricing';

export const REVIEW_DAYS = 90; // quarterly

// ---------------------------------------------------------------------------
// 1. Homepage service-focus module
// ---------------------------------------------------------------------------
export type FocusRow = {
  label: string;
  pmb: { text: string; href?: string };
  orm: string;
  local: string;
  /** Publish only validated service scope. False rows are hidden. */
  ready: boolean;
  gate?: string;
};

export const SERVICE_FOCUS: FocusRow[] = [
  {
    label: 'Actual search findings',
    pmb: { text: 'Free audit of your real results', href: '/free-scan' },
    orm: 'Search reputation',
    local: 'Search visibility',
    ready: true, // existing scanner: actual articles, URLs, verification
  },
  {
    label: 'Negative article strategy',
    pmb: { text: 'Repair', href: '/services/reputation-repair' },
    orm: 'Core focus',
    local: 'Varies',
    ready: true,
  },
  {
    label: 'Digital presence development',
    pmb: { text: 'Build', href: '/services/build-visibility' },
    orm: 'Varies',
    local: 'Core focus',
    ready: true, // Build service page is approved scope; expanded Build stays gated
  },
  {
    label: 'Ongoing reputation monitoring',
    pmb: { text: 'Protect', href: '/services/reputation-monitoring' },
    orm: 'Often offered',
    local: 'Often reviews and listings',
    ready: true, // managed Protect; software tiers are future
  },
  {
    label: 'Personal and business strategy',
    pmb: { text: 'Both', href: '/individuals' },
    orm: 'Varies by provider',
    local: 'Typically business',
    ready: true, // services for both; combined audits are NOT implied
  },
  {
    label: 'AI search intelligence',
    pmb: { text: 'Planned' },
    orm: 'Varies',
    local: 'Varies',
    ready: false,
    gate: 'Backend B7 (AI capture) validated and released',
  },
];

export const readyFocusRows = () => SERVICE_FOCUS.filter((row) => row.ready);

// ---------------------------------------------------------------------------
// 2. /compare provider table
// ---------------------------------------------------------------------------
export type Claim = {
  feature: 'focus' | 'price' | 'intake';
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
  claims: Claim[];
};

const LIVE = '2026-11-29';
const v = (feature: Claim['feature'], text: string, source: string, scope?: string): Claim =>
  ({ feature, text, scope, source, checked: LIVE, status: 'verified', approved: true });

const PMB_SITE = 'https://www.protectmybrand.com';

/** PMB's price claim follows approved, released plans only (src/data/pricing.ts). */
function pmbPrice(): Claim {
  const repair = publicPlans('repair').find((p) => !p.custom);
  return repair
    ? v('price', `${repair.monthly}/mo`, `${PMB_SITE}/pricing`, `${repair.name}; setup ${repair.setup}; scope is not necessarily equivalent`)
    : v('price', 'Quoted after your audit', `${PMB_SITE}/free-scan`, 'In writing, before you pay');
}

export const PROVIDERS: Provider[] = [
  {
    key: 'pmb',
    name: 'ProtectMyBrand',
    category: 'Reputation intelligence',
    claims: [
      v('focus', 'Personal and business reputation, presence, and monitoring', `${PMB_SITE}/`),
      pmbPrice(),
      v('intake', 'Free audit of actual search results', `${PMB_SITE}/free-scan`, 'Private report by email; no sales call required'),
    ],
  },
  {
    key: 'pros',
    name: 'Reputation Pros',
    category: 'Traditional ORM',
    claims: [
      v('focus', 'Repair, suppression, crisis, and AI reputation', 'https://reputationpros.com/', 'Individuals and businesses'),
      v('price', '$3,000/mo', 'https://reputationpros.com/pricing/', 'Foundation plan, 2 search terms; month to month'),
      v('intake', 'Free 30-minute assessment', 'https://reputationpros.com/', 'Consultation; a free audit is also offered'),
    ],
  },
  {
    key: 'x',
    name: 'Reputation X',
    category: 'Traditional ORM',
    claims: [
      v('focus', 'Search repair, executive and brand reputation, AI', 'https://www.reputationx.com/'),
      v('price', 'From $3,000/mo', 'https://www.reputationx.com/pricing', 'Targeted Suppression; described as a sample investment'),
      v('intake', 'Free assessment', 'https://www.reputationx.com/', 'Plus a free 0–100 RepuScore tool'),
    ],
  },
  {
    key: 'rd',
    name: 'ReputationDefender',
    category: 'Traditional ORM and privacy',
    claims: [
      v('focus', 'Personal reputation, executive, business, privacy', 'https://www.reputationdefender.com/'),
      v('price', 'Not listed on its site', 'https://www.reputationdefender.com/solutions', 'Free consultation'),
      v('intake', 'Free instant Report Card', 'https://www.reputationdefender.com/report-card', 'AI-graded; based on a name, not a person'),
    ],
  },
  {
    key: 'by',
    name: 'BrandYourself',
    category: 'Personal reputation and privacy',
    claims: [
      v('focus', 'Personal reputation, privacy, and business reviews', 'https://brandyourself.com/'),
      { feature: 'price', text: 'Managed from $599/mo', source: 'https://brandyourself.com/reputation-management-services', checked: LIVE, status: 'unverified', approved: false, note: 'Draft figure not found on 4 live pages; only an unlabeled "$2,000 /yr" on the software page. Row stays unpublished until confirmed.' },
      v('intake', 'Free 60-second risk scan', 'https://brandyourself.com/', 'Score and action plan; no credit card'),
    ],
  },
  {
    key: 'netrep',
    name: 'NetReputation',
    category: 'Traditional ORM',
    claims: [
      v('focus', 'Personal and business reputation, removal, AI visibility', 'https://www.netreputation.com/'),
      v('price', 'Not listed on its site', 'https://www.netreputation.com/', 'Free consultation'),
      v('intake', 'Free consultation', 'https://www.netreputation.com/', 'By phone or form'),
    ],
  },
  {
    key: 'brightlocal',
    name: 'BrightLocal',
    category: 'Local SEO software',
    claims: [
      v('focus', 'Local SEO, listings, and reviews', 'https://www.brightlocal.com/pricing/'),
      v('price', '$31/mo billed annually', 'https://www.brightlocal.com/pricing/', 'Track plan, 1 location; $41/mo billed monthly'),
      v('intake', 'Software free trial', 'https://www.brightlocal.com/pricing/', 'Managed services also offered'),
    ],
  },
  {
    key: 'repcom',
    name: 'Reputation.com',
    category: 'Enterprise reviews and listings software',
    claims: [
      v('focus', 'Reviews, listings, and reputation analytics for multi-location brands', 'https://reputation.com/'),
      v('price', '$80/location/mo', 'https://reputation.com/pricing/', 'Rep Core plan'),
      v('intake', 'Demo or talk to sales', 'https://reputation.com/pricing/'),
    ],
  },
];

export const FEATURES: { key: Claim['feature']; label: string }[] = [
  { key: 'focus', label: 'Publicly described focus' },
  { key: 'price', label: 'Published starting price' },
  { key: 'intake', label: 'Audit or first step' },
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

export const lastChecked = () => PROVIDERS.flatMap((p) => p.claims.map((c) => c.checked)).sort().at(-1) ?? '';

export const prettyDate = (iso: string) =>
  iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
