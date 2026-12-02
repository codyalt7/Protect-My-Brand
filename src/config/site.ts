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
  // Mailing address (Cody, 30 Nov 2026). Shown on the contact page, in emails and in
  // structured data. Everything is handled online; there is no walk-in office.
  street: '1000 Biscayne Boulevard',
  postalCode: '33132',
  city: 'Miami',
  region: 'FL',
  regionName: 'Florida',
  country: 'US',
  /** Locked. Do not rewrite. Used in footer, Home <title>, Home og:title, schema slogan. */
  tagline: 'Protect My Brand: your name, fixed and built in Google and AI search.',
  // Share card (versioned, so apps that cached the old site's preview fetch it again).
  ogImage: 'https://www.protectmybrand.com/share/pmb-home-v2.png',
  ogImageAlt: 'ProtectMyBrand, Reputation Intelligence. Be Found. Be Trusted. Be Protected.',
  // The free audit's own card: free-scan and the ad landers.
  ogImageAudit: 'https://www.protectmybrand.com/share/pmb-free-audit-v2.png',
  ogImageAuditAlt: 'ProtectMyBrand free audit: What do people find when they search you? Google results and AI answers, checked and verified.',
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
   * Publish ProtectMyBrand's approved prices (src/data/pricing.ts) on /pricing,
   * service pages and /compare. Off hides every ProtectMyBrand price and stops
   * generating /pricing.
   */
  // One switch for every buy button: the pricing page, /plans.json, reports and emails.
  // On (Cody, 2 Dec 2026): checkout runs on Commas (links in src/data/pricing.ts).
  checkoutLive: true,
  showPrices: true, // Cody: ladder approved 29 Nov 2026; monthly billing, Intro $497 and setups revised 2 Dec 2026 (see src/data/pricing.ts)
  /**
   * Crisis figures (from $10,000 per project). Only check:copy reads this:
   * off makes the check fail if Crisis figures appear.
   */
  showCrisisSetup: true, // Cody approved the ladder (Crisis from $10,000 per project), 29 Nov 2026
  /**
   * /compare is live (indexable, footer, sitemap) while this is on AND every
   * published claim is verified within REVIEW_DAYS (src/data/compare.ts,
   * compareLive). Stale claims unpublish the page; they never fail the build.
   */
  publishCompare: true, // competitor claims verified live 29 Nov 2026; unverified rows stay hidden
  /**
   * Homepage comparison chart (Cody, 29 Nov 2026). Lives inside homepage
   * section 4 so Home keeps six sections. Shows only service-focus rows marked
   * `ready` in src/data/compare.ts (at least three); otherwise Home falls back
   * to the method/limits line.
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
  bookingUrl: 'https://calendly.com/pmb-protectmybrand/protect-my-brand-crisis-call',
  /**
   * Application link for plans sold by application (Repair Private): ideally a
   * booking page that asks the application questions before the consult call
   * (e.g. a Calendly routing form). Empty = bookingUrl, else an email with the
   * application questions filled in.
   */
  applyUrl: '',
  /** Published phone number. Empty = email only (brief default). */
  phone: '',
  /** LinkedIn company page etc. Only profiles that really exist. */
  sameAs: [] as string[],
} as const;

export const mailto = (subject?: string) =>
  `mailto:${SITE.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;

export const bookCallHref = () => DECISIONS.bookingUrl || mailto('Book a call');
/** "Book a call" only when a real booking link exists; otherwise the button opens an email. */
export const bookCallLabel = () => (DECISIONS.bookingUrl ? 'Book a call' : 'Request a call');

/** Questions asked of top-tier applicants when no application form is configured. */
export const APPLY_QUESTIONS = [
  'Name or business:',
  'Website or main profile:',
  'What shows up now when people search (links help):',
  'How many names or brands are involved:',
  'When do you need this handled:',
  'Best phone number and times for a consult call:',
];

export const applyHref = (plan = 'Repair Private') =>
  DECISIONS.applyUrl || DECISIONS.bookingUrl ||
  `mailto:${SITE.email}?subject=${encodeURIComponent(`${plan} application`)}&body=${encodeURIComponent(APPLY_QUESTIONS.join('\n\n') + '\n')}`;

/** Prices and release gates: src/data/pricing.ts. Competitor claims and sources: src/data/compare.ts. */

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
  privacy: '30 November 2026',
  cookies: '30 November 2026',
} as const;
