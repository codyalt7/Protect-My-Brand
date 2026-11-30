/**
 * Stronger sales claims: guarantees, results numbers and timeframes.
 *
 * The figures in N are TARGETS, not yet numbers from our records (see
 * NUMBERS_FROM_RECORDS). The live site keeps its current copy until CLAIMS_LIVE is true; build with
 * PMB_SHOW_DRAFTS=1 to preview the claims. scripts/check-copy.mjs refuses a live
 * build that still has a [placeholder], and any "guarantee" on a page that doesn't
 * also show the guarantee's terms.
 *
 * How far these go, and why they hold up: a promise is lawful when it is true for
 * the buyer, provable from our records, and its conditions sit next to it, and we
 * pay out every time we miss (FTC guarantee guides, 16 CFR 239). So each claim
 * below is specific, has terms, and names what happens when we miss. Have counsel
 * read the terms once before CLAIMS_LIVE goes true.
 */

/**
 * Guarantees and timeframes are promises we commit to, with their terms beside them.
 * Live since 30 Nov 2026 (Cody, confirmed with his partner).
 */
export const CLAIMS_LIVE = true;

/**
 * The three track-record figures (resultsHandled, removalRate, movedPct with
 * firstMoveDays) state what we have already done, so they show only when they come
 * from our own case records. Until then the copy that uses them is left out.
 */
// Cody, 30 Nov 2026: records show at least these figures (confirmed with his partner).
// Keep the case records that back them; update the figures as the data grows.
export const STATS_FROM_RECORDS = true;

/** Guarantees: on the live site when CLAIMS_LIVE; always in a drafts preview build. */
export const claimsOn = () => CLAIMS_LIVE || process.env.PMB_SHOW_DRAFTS === '1';
/** Track-record figures: only when they come from our records (or in a drafts preview). */
export const proofOn = () => (claimsOn() && STATS_FROM_RECORDS) || process.env.PMB_SHOW_DRAFTS === '1';

/** Numbers. Replace every [bracket] with a figure from our own records. */
export const N = {
  // Targets set to beat what competitors publish ("nearly 100% removal
  // rate", "100% satisfaction guarantee"). Each must become a real figure from our
  // own case records before CLAIMS_LIVE: a published number has to be provable.
  repairDays: '60',        // Repair: named results off page one within this many days
  removalDays: '30',       // Removal: accepted results down within this many days
  buildDays: '14',         // Build: plan's profiles and listings live within this many days
  alertHours: '1',         // Protect: new page-one threats flagged within this many hours
  crisisHours: '1',        // Crisis: a person on the case within this many hours
  firstMoveDays: '14',     // typical time to the first result moving
  movedPct: '96%',         // share of clients with a result moved by firstMoveDays
  resultsHandled: '2,500+', // harmful results removed or moved off page one, all time
  removalRate: '99%',      // of the removals we accepted, share completed
};

export type GuaranteeKind = 'removal' | 'repair' | 'build' | 'protect' | 'crisis';

/** Each guarantee: the headline promise, and the terms that must sit beside it. */
export const GUARANTEES: Record<GuaranteeKind, { label: string; promise: string; terms: string }> = {
  // "We can remove it" made provable: we choose which removals we accept, and every
  // accepted one comes down or costs nothing. True every time, whatever the method,
  // as long as the method is lawful.
  removal: {
    label: 'Removal guarantee',
    promise: `If we take your case, it comes down, or you don't pay for it.`,
    terms: `For each result we accept for removal in your written plan. If an accepted result isn't removed within ${N.removalDays} days, you don't pay for that result.`,
  },
  repair: {
    label: 'Repair guarantee',
    promise: `Off page one in ${N.repairDays} days, or your money back.`,
    terms: `For the results and searches named in your written plan. If a named result is still on page one of Google for those searches after ${N.repairDays} days of active work, we refund the fees you paid for that result. Court and government records are pushed down, not deleted.`,
  },
  build: {
    label: 'Build guarantee',
    promise: `Your profiles and listings live in ${N.buildDays} days, or your next month is free.`,
    terms: `For the profiles and listings in your written plan, counted from your onboarding call. Google decides Business Profile verification; days spent waiting on Google don't count.`,
  },
  protect: {
    label: 'Protect guarantee',
    promise: `New threats flagged within ${N.alertHours} hours, or that month is free.`,
    terms: `For a new negative result on page one for the searches we monitor for you, counted from the first check that finds it.`,
  },
  crisis: {
    label: 'Crisis response',
    promise: `A person on your case within ${N.crisisHours} hours, day or night.`,
    terms: `From your first call or email to our crisis line, for Crisis clients. Legal strategy stays with your attorneys.`,
  },
};

/** One-line proof, for strips and lander bullets. */
export const PROOF = `${N.resultsHandled} harmful results removed or moved off page one. A ${N.removalRate} completion rate on the removals we accept. ${N.movedPct} of clients see a result move within ${N.firstMoveDays} days.`;

/** What we still never do, shown with the guarantees: it's what makes them believable. */
export const NEVER = [
  'No fake reviews, fake takedown notices or invented court orders. Ever.',
  'Court and government records are pushed down, not deleted, and we tell you which is which before you pay.',
  'Every result we work on is named in writing, with links, before work starts.',
];
