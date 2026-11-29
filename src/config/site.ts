/**
 * Single source of truth for facts, decisions, and switches.
 *
 * Every public claim on the site must come from the build brief (Appendix B)
 * or from Cody / Branden in writing. If a value below is a placeholder, the
 * page shows the brief's default wording instead of inventing something.
 */

export const SITE = {
  name: 'Protect My Brand',
  /** Master wordmark (master brief §01). "My" is set in royal blue. */
  wordmark: 'ProtectMyBrand',
  /** Descriptor. Omit at tiny sizes rather than make it unreadable. */
  descriptor: 'Reputation Intelligence',
  legalName: 'Protect My Brand LLC',
  url: 'https://www.protectmybrand.com',
  email: 'pmb@protectmybrand.com',
  city: 'Miami',
  region: 'FL',
  regionName: 'Florida',
  country: 'US',
  founder: 'Branden Condy',
  /** Locked. Do not rewrite. Used in footer, Home <title>, Home og:title, schema slogan. */
  tagline: 'Protect My Brand: your name, fixed and built in Google and AI search.',
  ogImage: 'https://www.protectmybrand.com/og.png',
  /** Required promise, word for word, on Home, Free Scan, and every lander. */
  promise: 'Free scan. No sales call required. If we do not find a real problem, we will tell you.',
  /** Lead magnet and CTA (master brief §01). */
  audit: 'Free Digital Presence & Reputation Audit',
  cta: 'Get My Free Audit',
  /** Audit support line (Final Handoff §08, Competitive Strategy Update §02). Backed by the existing scanner's real searches and verification. */
  auditSupport: 'Real search results. Verified findings. A clear path forward.',
  /** Customer-facing audit description (Final Handoff §08). */
  auditDescription: 'Discover your actual search results, articles, reviews, reputation risks and opportunities to strengthen your online presence.',
  /** Positioning line (master brief §03/§04). */
  positioning: 'We help individuals and businesses build, repair and protect their reputations across Google and AI search.',
  copyrightYear: 2026,
} as const;

/** Open decisions from the brief. Flip these only when Cody or Branden confirms. */
export const DECISIONS = {
  /**
   * Show the suggested competitive prices (brief §12) on service pages and /compare.
   * Default false: the brief says do not publish them until Cody confirms.
   */
  showPrices: false,
  /**
   * Crisis setup range ($10k–$30k) is on the live site, but the master brief
   * says pricing remains unapproved and Crisis setup is "subject to confirmation".
   */
  showCrisisSetup: false,
  /**
   * /compare goes live (footer link, sitemap, indexable) only after competitor
   * prices and scope are re-verified (master brief §06). Until then it is noindex.
   */
  publishCompare: false,
  /**
   * Homepage comparison chart (Cody, 29 Nov 2026). Lives inside homepage
   * section 4 so Home keeps six sections. Renders only when every cell in
   * the homepage rows is known, sourced, live-verified and under 45 days old;
   * otherwise Home falls back to the method/limits line.
   */
  homeCompare: true,
  /** "Cancel anytime" is on the live pricing page. Keep only while billing works that way. */
  cancelAnytime: true,
  /**
   * Personal / business / both selection in the audit UI. Off until Branden
   * approves the backend contract (Competitive Strategy Update §04). Launch is
   * the existing single-subject scan with a rebranded UI.
   */
  auditPathSelector: false,
  /** Booking URL (Calendly, SavvyCal...). Empty = mailto fallback per the brief. */
  bookingUrl: '',
  /** Published phone number. Empty = email only (brief default). */
  phone: '',
  /** LinkedIn company page etc. Only profiles that really exist. */
  sameAs: [] as string[],
} as const;

export const mailto = (subject?: string) =>
  `mailto:${SITE.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;

export const bookCallHref = () => DECISIONS.bookingUrl || mailto('Book a call');

/**
 * Suggested prices from brief §12. NOT published unless DECISIONS.showPrices is true.
 * Figures are suggestions for Cody, not facts.
 */
export const SUGGESTED_PRICES = {
  repair: [
    { name: 'Repair Core', price: '$2,250/mo', setup: 'No setup fee' },
    { name: 'Repair Plus', price: '$3,750/mo', setup: 'No setup fee' },
    { name: 'Repair Intensive', price: '$5,625/mo', setup: 'No setup fee' },
    { name: 'Repair Private', price: 'From $7,500/mo', setup: 'Quoted in writing' },
  ],
  protect: [
    { name: 'Protect Managed', price: '$497/mo', setup: 'One name or brand' },
    { name: 'Protect Plus', price: '$997/mo', setup: 'More terms and reviews' },
    { name: 'Protect Executive', price: '$1,497/mo', setup: 'Named monthly scorecard' },
  ],
  build: [
    { name: 'Build Starter', price: '$497/mo', setup: '$1,500 setup' },
    { name: 'Build Pro', price: '$997/mo', setup: '$3,500 setup' },
    { name: 'Build Authority', price: '$1,997/mo', setup: 'From $7,500 setup' },
  ],
  crisisMonthly: '$5,625 to $7,500/mo if the situation stays active',
} as const;

/** Published fact (Appendix B): Crisis setup from $10,000, severe cases up to $30,000. */
export const CRISIS_SETUP = 'Crisis setup starts from $10,000. Severe cases can run up to $30,000.';

export const PRICE_FALLBACK = 'We quote after your audit. Your free audit includes the figure for your case. Plans are month to month.';

/** Competitor figures, verified from each firm's own site (brief §12.1). */
export const COMPARE_CHECKED = '28 November 2026';
export const COMPARE_SOURCES = {
  pros: 'https://www.reputationpros.com/',
  x: 'https://www.reputationx.com/pricing',
} as const;

export const NAV = [
  { label: 'Repair', href: '/services/reputation-repair' },
  { label: 'Protect', href: '/services/reputation-monitoring' },
  { label: 'Build', href: '/services/build-visibility' },
  { label: 'Crisis', href: '/services/crisis-response' },
  { label: 'About', href: '/about' },
] as const;

export const SERVICES = [
  {
    key: 'repair',
    name: 'Repair',
    href: '/services/reputation-repair',
    line: 'Remove what qualifies, and work to push down the rest.',
  },
  {
    key: 'protect',
    name: 'Protect',
    href: '/services/reputation-monitoring',
    line: 'Monitor and verify changes.',
  },
  {
    key: 'build',
    name: 'Build',
    href: '/services/build-visibility',
    line: 'Establish accurate visibility when little or none exists.',
  },
  {
    key: 'crisis',
    name: 'Crisis',
    href: '/services/crisis-response',
    line: 'Get human help when a new issue spreads.',
  },
] as const;

/** Audience paths (master brief §03). Personal and business audits use the same scanner. */
export const AUDIENCES = [
  { key: 'personal', label: 'For individuals', href: '/individuals', short: 'Me (personal)' },
  { key: 'business', label: 'For businesses', href: '/businesses', short: 'My business' },
] as const;

/** Date shown on legal pages. Set to the launch date once counsel signs off. */
export const LEGAL_UPDATED = {
  terms: '29 November 2026',
  privacy: '29 November 2026',
  cookies: '29 November 2026',
} as const;
