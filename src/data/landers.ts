/**
 * Ads landers (/lp/...). Off-nav, one avatar each (brief §4.11).
 * Word caps: H1 <= 12 words, opening <= 40 words, each block <= 50 words.
 * Never mix "fix bad press" and "build a presence" on one lander.
 *
 * creator-reputation and get-on-google were added for the creator and
 * no-presence push. They follow the same rules and use only brief facts.
 */
import type { QA } from '../lib/schema';
import { claimsOn, proofOn, N, GUARANTEES, PROOF } from './claims';

export type Lander = {
  slug: string;
  avatar: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  sub: string;
  kind: 'repair' | 'presence';
  variant: 'default' | 'presence';
  /** Preselected audit path; omit when the visitor could be either. */
  path?: 'personal' | 'business';
  /** Sample report to show when it differs from `path` ('brand': online brand or founder, no Business Profile row). */
  sample?: 'personal' | 'business' | 'brand';
  note?: string;
  situations?: { title: string; items: string[] };
  mechanism: { title: string; text: string };
  hard: { title: string; text: string };
  why: string[];
  limits: string;
  faqs: QA[];
  related?: { label: string; href: string }[];
};

const REPAIR_WHY_BASE = [
  'Verified matches before any work starts.',
  'The correct route for each result: remove, correct, or push down.',
  'Proof of every move, with links.',
  'If there is nothing to fix, we will say so.',
];
const PRESENCE_WHY_BASE = [
  'A presence audit with links and dates, before you pay.',
  'Only what you qualify for. We will say no when a request does not qualify.',
  'Accurate profiles and pages you can check, with links.',
  'If there is nothing to fix, we will say so.',
];
const REPAIR_WHY = claimsOn() ? [GUARANTEES.repair.promise, GUARANTEES.removal.promise, ...(proofOn() ? [PROOF] : []), ...REPAIR_WHY_BASE.slice(1, proofOn() ? 3 : 4)] : REPAIR_WHY_BASE;
const PRESENCE_WHY = claimsOn() ? [GUARANTEES.build.promise, ...(proofOn() ? [PROOF] : []), ...PRESENCE_WHY_BASE.slice(0, proofOn() ? 3 : 4)] : PRESENCE_WHY_BASE;

// Timeline box. With the claims on it states the guarantee; the lander renders the terms beside it.
const REPAIR_LIMITS_BASE = 'Your report arrives by email, usually in under 10 minutes. Repair work usually takes months. Search engines and publishers decide what stays and what moves. We do not promise a removal, a ranking, or a date.';
const PRESENCE_LIMITS_BASE = 'Your report arrives by email, usually in under 10 minutes. Presence work usually takes months. Google decides verification and what appears. We cannot promise a listing, a rank, a knowledge panel, or a date.';

const REPAIR_LIMITS = claimsOn()
  ? `Your report arrives by email, usually in under 10 minutes.${proofOn() ? ` ${N.movedPct} of clients see a result move within ${N.firstMoveDays} days.` : ''} Repair guarantee: off page one in ${N.repairDays} days, or your money back.`
  : REPAIR_LIMITS_BASE;
const PRESENCE_LIMITS = claimsOn()
  ? `Your report arrives by email, usually in under 10 minutes. Build guarantee: the profiles and listings in your plan live in ${N.buildDays} days, or your next month is free.`
  : PRESENCE_LIMITS_BASE;

/** "Can you remove ...?" answers: today's careful line, or the guarantee when claims are on. */
const removeA = (today: string) => claimsOn()
  ? `Yes, when it qualifies under the site's own rules or the law, and we tell you which ones do before you pay. ${GUARANTEES.removal.promise} What can't be removed, we push off page one in ${N.repairDays} days, or your money back.${/patient information/.test(today) ? ' We never use patient information.' : ''}`
  : today;

const scanQA = (who: string): QA => ({
  q: 'What does the free audit include?',
  a: `A private report of what we can verify on page one for ${who}, what belongs to you, and a recommended next step. If there is nothing to fix, we say so.`,
});
const timeQA = (work: string): QA => ({
  q: 'How long does it take?',
  a: claimsOn()
    ? `Your report arrives by email, usually in under 10 minutes.${proofOn() ? ` ${N.movedPct} of clients see a result move within ${N.firstMoveDays} days, and the` : ' The'} work comes with a written guarantee and terms.`
    : `Your report arrives by email, usually in under 10 minutes. ${work} usually ${/ and /.test(work) ? 'take' : 'takes'} months. We will not give a date for a result to move.`,
});

export const LANDERS: Lander[] = [
  {
    slug: 'repair',
    avatar: 'Negative results',
    metaTitle: 'See What Page One Says About You | Protect My Brand',
    metaDescription: claimsOn() ? 'Check what ranks for your name, verify it is yours, then remove what qualifies and push down the rest. Free audit. Written guarantee.' : 'Check what ranks for your name, verify it is yours, then remove what qualifies and push down the rest. Free audit. No promised removal or date.',
    h1: 'See what page one says about you.',
    sub: 'If a result is hurting you, we first check that it is actually yours. Then we remove what qualifies, and work to push down the rest.',
    kind: 'repair',
    variant: 'default',
    mechanism: {
      title: 'Why past attempts stall, and what works.',
      text: 'Most fixes go wrong at the start: the wrong result, the wrong route, or one burst of posts that fades. We verify what is yours, remove what qualifies under a platform or publisher policy, and push down the rest with accurate pages.',
    },
    hard: {
      title: 'Why this is hard to do alone.',
      text: 'Same-name matches are common. Each platform and publisher has its own removal rules. And new pages only compete when they are accurate and published consistently, month after month.',
    },
    why: REPAIR_WHY,
    limits: REPAIR_LIMITS,
    faqs: [
      { q: 'Can you remove a negative Google result?', a: removeA('Sometimes, when a platform or publisher policy allows it. If not, we work to push it down with accurate pages. We do not promise a removal or a ranking.') },
      scanQA('your name'),
      timeQA('Repair work'),
    ],
  },
  {
    slug: 'executives',
    path: 'personal',
    avatar: 'Founders and executives',
    metaTitle: 'Reputation for Founders and Executives | Protect My Brand',
    metaDescription: claimsOn() ? 'Investors and hires search your name. We verify what ranks, then repair, protect, or build your presence. Free audit. Written guarantee.' : 'Investors and hires search your name. We verify what ranks, then repair, protect, or build your presence. Free audit. No promised ranking or date.',
    h1: 'Investors and hires will search your name.',
    sub: 'Page one should match the work you do. We verify what is ranking, then repair, protect, or build the presence around your name.',
    kind: 'repair',
    variant: 'default',
    mechanism: {
      title: 'Why past attempts stall, and what works.',
      text: 'Executive name searches often mix old news, a namesake, and thin profiles. We verify what belongs to you, remove what qualifies, push down the rest, and build accurate pages where your presence is thin.',
    },
    hard: {
      title: 'Why this is hard to do alone.',
      text: 'Same-name executives are common, bios go stale, and press coverage is not yours to edit. Platform rules decide removals, and accurate pages only compete when they are published consistently.',
    },
    why: REPAIR_WHY,
    limits: REPAIR_LIMITS,
    faqs: [
      { q: 'Can you remove a negative result about me or my company?', a: removeA('Sometimes, when a platform or publisher policy allows it. If not, we work to push it down with accurate pages. We do not promise a removal or a ranking.') },
      scanQA('your name and company'),
      timeQA('Repair and presence work'),
    ],
  },
  {
    slug: 'attorneys',
    avatar: 'Attorneys',
    metaTitle: 'Reputation for Attorneys | Protect My Brand',
    metaDescription: 'See what clients find when they search your name. We help you respond, correct what is wrong, and put accurate information first. No fake reviews.',
    h1: 'What do clients find when they search your name?',
    sub: 'A review or an old mention can sit at the top of a lawyer search. We help you respond, correct what is wrong, and put accurate information first. We do not post fake reviews.',
    note: 'Professional advertising rules vary by state; we will not ask you to break them.',
    kind: 'repair',
    variant: 'default',
    mechanism: {
      title: 'Why past attempts stall, and what works.',
      text: 'We verify what is yours, remove what qualifies under a platform policy, correct what the source can fix, and build accurate profiles and pages so the first thing a client sees is the right one.',
    },
    hard: {
      title: 'Why this is hard to do alone.',
      text: 'Each review platform has its own rules, and advertising rules limit what lawyers can say. Same-name attorneys are common. Accurate pages need steady publishing to compete.',
    },
    why: REPAIR_WHY,
    limits: REPAIR_LIMITS,
    faqs: [
      { q: 'Can you remove a negative review or Google result?', a: removeA('Sometimes, when a platform or publisher policy allows it. If not, we help you respond and work to push it down with accurate pages. We do not promise a removal or a ranking.') },
      scanQA('your name and firm'),
      timeQA('Repair work'),
    ],
  },
  {
    slug: 'doctors',
    avatar: 'Doctors, dentists, and med spas',
    metaTitle: 'Reputation for Doctors and Clinics | Protect My Brand',
    metaDescription: 'Your name search should lead to you. We help clinicians verify what is theirs, request reviews the right way, and build an accurate presence.',
    h1: 'Your name search should lead to you, not a mess of reviews.',
    sub: 'We help clinics and clinicians verify what belongs to them, request reviews the right way, and build a clear, accurate presence. No fake reviews. No use of patient information.',
    kind: 'repair',
    variant: 'default',
    mechanism: {
      title: 'Why past attempts stall, and what works.',
      text: 'Clinician searches mix review sites, directories with old details, and doctors with similar names. We verify what is yours, correct listings at the source, remove what qualifies, and build accurate pages.',
    },
    hard: {
      title: 'Why this is hard to do alone.',
      text: 'Review platforms set their own rules, and privacy rules limit how you can reply. Directory errors spread. Accurate pages only compete when they are published and kept up consistently.',
    },
    why: REPAIR_WHY,
    limits: REPAIR_LIMITS,
    faqs: [
      { q: 'Can you remove a negative review or Google result?', a: removeA('Sometimes, when a platform or publisher policy allows it. If not, we work to push it down with accurate pages. We never use patient information, and we do not promise a removal.') },
      scanQA('your name or practice'),
      timeQA('Repair and presence work'),
    ],
  },
  {
    slug: 'creators',
    path: 'personal',
    avatar: 'Creators and influencers: presence',
    metaTitle: 'Search Presence for Creators | Protect My Brand',
    metaDescription: 'Make sure your real profile is the first thing people find. We help you claim handles, build a hub you own, and watch for copycat pages.',
    h1: 'Make sure your real profile is the first thing people find.',
    sub: 'Impersonators and thin search results can confuse your audience. We help you claim handles, put a real hub in place, and watch for copycat pages.',
    kind: 'presence',
    variant: 'default',
    mechanism: {
      title: 'Why past attempts stall, and what works.',
      text: 'Your audience and brand partners search your name. We verify which profiles are really yours, help you report impersonators through each platform’s process, build a hub you own, and keep your bios consistent.',
    },
    hard: {
      title: 'Why this is hard to do alone.',
      text: 'Every platform has its own impersonation process, and copycats come back. A search for your name only settles on the real you when your own pages are accurate and kept consistent.',
    },
    why: PRESENCE_WHY,
    limits: PRESENCE_LIMITS,
    faqs: [
      { q: 'What if nothing bad is there, I just do not show up?', a: 'That is the Build plan: help you appear accurately on Google and in the places brand partners and fans look.' },
      scanQA('your name and handles'),
      timeQA('Presence work'),
    ],
    related: [{ label: 'Something negative is ranking instead', href: '/lp/creator-reputation' }],
  },
  {
    slug: 'creator-reputation',
    path: 'personal',
    avatar: 'Creators and influencers: repair',
    metaTitle: 'Reputation Repair for Creators | Protect My Brand',
    metaDescription: claimsOn() ? 'Callout threads and drama videos can sit above your real work. We verify what ranks, remove what qualifies, and push down the rest. Written guarantee.' : 'Callout threads and drama videos can sit above your real work. We verify what ranks, remove what qualifies, and push down the rest. No promised removal.',
    h1: 'A bad week online should not define your name search.',
    sub: 'Callout threads, drama videos, and old posts can sit above your real work. We verify what ranks, remove what qualifies under platform rules, and push down the rest with accurate pages.',
    kind: 'repair',
    variant: 'default',
    mechanism: {
      title: 'Why past attempts stall, and what works.',
      text: 'Criticism and commentary usually stay up. Impersonation, shared private information, and faked images often have a platform route. We check each result, use the route that applies, and build accurate pages about your work.',
    },
    hard: {
      title: 'Why this is hard to do alone.',
      text: 'Replying in public can keep a story alive. Each platform treats each kind of post differently. And push-down only works with accurate pages, published consistently, over months.',
    },
    why: REPAIR_WHY,
    limits: REPAIR_LIMITS,
    faqs: [
      { q: 'Can you remove a video or thread about me?', a: removeA('Sometimes, when a platform policy allows it. Criticism usually stays. Then we work to push it down with accurate pages. We do not promise a removal or a ranking.') },
      scanQA('your name and handles'),
      timeQA('Repair work'),
    ],
    related: [{ label: 'Nothing bad, just hard to find', href: '/lp/creators' }],
  },
  {
    slug: 'brands',
    path: 'business',
    avatar: 'Consumer and ecommerce brands',
    metaTitle: 'Brand Search Protection | Protect My Brand',
    metaDescription: 'Your brand name should lead to your store and real reviews. We verify what ranks, act on copycats where a policy applies, and help accurate pages compete.',
    h1: 'Your brand name should lead to your store and real reviews.',
    sub: 'We verify what ranks for your name, work on copycats and complaint threads when a policy applies, and help accurate pages compete.',
    kind: 'repair',
    variant: 'default',
    mechanism: {
      title: 'Why past attempts stall, and what works.',
      text: 'Brand searches pull in copycat stores, complaint threads, and review sites. We verify what is about you, request removal where a policy applies, and help your store, profiles, and accurate pages compete for your name.',
    },
    hard: {
      title: 'Why this is hard to do alone.',
      text: 'Copycats move fast, and each platform has its own reporting rules. Genuine complaints stay up. Accurate pages only compete when they are published and kept up consistently.',
    },
    why: REPAIR_WHY,
    limits: REPAIR_LIMITS,
    faqs: [
      { q: 'Can you remove a copycat or complaint result?', a: removeA('Sometimes, when a platform or publisher policy allows it. If not, we work to push it down with accurate pages. We do not promise a removal or a ranking.') },
      scanQA('your brand'),
      timeQA('Repair work'),
    ],
  },
  {
    slug: 'local-business',
    path: 'business',
    avatar: 'Local businesses with no or unclaimed Business Profile',
    metaTitle: 'Get Your Business on Google | Protect My Brand',
    metaDescription: 'No Business Profile, or one you never claimed? We check eligibility, help you get set up and verified, and build accurate pages. Google decides verification.',
    h1: 'If you are not on Google, you are easy to skip.',
    sub: 'Many local businesses have no Business Profile, or one they never claimed. We check eligibility, help you get set up and verified, and build the accurate pages that should sit next to it. Google decides verification.',
    kind: 'presence',
    variant: 'presence',
    situations: {
      title: 'Where local businesses get stuck.',
      items: [
        'No Business Profile yet.',
        'A profile you never claimed, or one an old agency set up.',
        'Verification that did not go through.',
        'A suspended or duplicate profile.',
        'A home-based business that should not show its address.',
      ],
    },
    mechanism: {
      title: 'What we do.',
      text: 'A presence audit; Google Business Profile setup and cleanup when you qualify; branded search and profile pages; a monthly note with links. Knowledge-panel and AI-answer work only as accuracy support, never as a promised placement.',
    },
    hard: {
      title: 'Why this is hard to do alone.',
      text: 'Google sets the rules for who qualifies and how verification works. Duplicate profiles or the wrong address can cause problems. Your name, address, and hours need to match everywhere they appear.',
    },
    why: PRESENCE_WHY,
    limits: PRESENCE_LIMITS,
    faqs: [
      { q: 'What if nothing bad is there, we just do not show up?', a: 'That is the Build plan: help you appear accurately on Google and in the places people look, including a Business Profile when you qualify.' },
      { q: 'What does the free presence audit include?', a: 'A private report of what appears for your business, what is missing, and a recommended next step. If there is nothing to fix, we say so.' },
      timeQA('Presence work'),
    ],
    related: [
      { label: 'Build service', href: '/services/build-visibility' },
      { label: 'Compare plans', href: '/compare' },
    ],
  },
  {
    // Priority segment for outbound Build (Competitive Strategy Update §07). No outreach is sent from this build.
    slug: 'contractors',
    path: 'business',
    avatar: 'Home-service contractors: roofing, HVAC, plumbing, general contractors',
    metaTitle: 'Get Found by Homeowners on Google | Protect My Brand',
    metaDescription: 'Roofers, HVAC, plumbers and contractors: see what homeowners find on Google, what is missing, and how to show up accurately. Free presence audit.',
    h1: 'Homeowners search before they call. Make sure they find you.',
    sub: 'Roofing, HVAC and plumbing companies and contractors can have a thin or inconsistent Google presence. We check what homeowners find and what is missing, and help you show up accurately. Google decides verification.',
    kind: 'presence',
    variant: 'presence',
    situations: {
      title: 'Where service businesses get stuck.',
      items: [
        'No Business Profile, or one you never claimed.',
        'A service-area business unsure whether to show its address.',
        'Different phone numbers or hours across directories.',
        'A thin branded search: little beyond your own site.',
        'Old listings from a previous address or business name.',
      ],
    },
    mechanism: {
      title: 'What we do.',
      text: 'A presence audit; Google Business Profile setup and cleanup when you qualify, including service-area settings; consistent directory listings; branded search and profile pages; the same review invitation to every customer; a monthly note with links.',
    },
    hard: {
      title: 'Why this is hard to do alone.',
      text: 'Google sets the rules for who qualifies and how verification works, including for service-area businesses. Your name, phone, and hours need to match everywhere. And busy seasons leave little time to keep profiles current.',
    },
    why: PRESENCE_WHY,
    limits: PRESENCE_LIMITS,
    faqs: [
      { q: 'Do we qualify for a Business Profile?', a: 'If you serve customers at their location, Google’s rules let you list a service area instead of showing your address. We check your case and tell you. Google decides verification.' },
      { q: 'What does the free presence audit include?', a: 'A private report of what appears for your business, what is missing, and a recommended next step. If there is nothing to fix, we say so.' },
      timeQA('Presence work'),
    ],
    related: [{ label: 'Build service', href: '/services/build-visibility' }],
  },
  {
    slug: 'get-on-google',
    sample: 'brand',
    avatar: 'Brands and people with no Google presence (not local)',
    metaTitle: 'Show Up When People Search Your Name | Protect My Brand',
    metaDescription: 'New brand, founder, or online business with a thin name search? We check what appears and what is missing, then build accurate profiles and pages.',
    h1: 'Search your brand name. If little comes up, start here.',
    sub: 'New brands, founders, and online businesses can have a thin or confusing name search. We check what appears and what is missing, then build accurate profiles and pages so the right you shows up.',
    kind: 'presence',
    variant: 'presence',
    mechanism: {
      title: 'What we do.',
      text: 'A presence audit with links and dates; a clear bio or company page; profiles on high-authority sites that fit; structured data on your own pages; and checks of how AI assistants describe you. Each month, a note on what went live.',
    },
    hard: {
      title: 'Why this is hard to do alone.',
      text: 'A name search settles on what is accurate, consistent, and linked together. That takes the right profiles, matching details, and steady publishing. Online-only businesses do not qualify for a Business Profile, so the work is different.',
    },
    why: PRESENCE_WHY,
    limits: PRESENCE_LIMITS,
    faqs: [
      { q: 'What if nothing bad is there, I just do not show up?', a: 'That is the Build plan: help you appear accurately on Google and in the places people look when they check you out.' },
      { q: 'What does the free presence audit include?', a: 'A private report of what appears for your name, what is missing, and a recommended next step. If there is nothing to fix, we say so.' },
      timeQA('Presence work'),
    ],
    related: [
      { label: 'Build service', href: '/services/build-visibility' },
      { label: 'Compare plans', href: '/compare' },
    ],
  },
];
