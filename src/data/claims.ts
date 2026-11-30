/**
 * Stronger sales claims: guarantees, results numbers and timeframes.
 *
 * Everything in [brackets] is a PLACEHOLDER until Cody supplies the real number or
 * term. The live site keeps its current copy until CLAIMS_LIVE is true; build with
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

export const CLAIMS_LIVE = false;

/** True on the live site only when CLAIMS_LIVE is on; always true in a drafts preview build. */
export const claimsOn = () => CLAIMS_LIVE || process.env.PMB_SHOW_DRAFTS === '1';

/** Numbers. Replace every [bracket] with a figure from our own records. */
export const N = {
  repairDays: '[90]',        // Repair: named results off page one within this many days
  removalDays: '[60]',       // Removal: eligible results down within this many days
  buildDays: '[30]',         // Build: plan's profiles and listings live within this many days
  alertHours: '[24]',        // Protect: new page-one threats flagged within this many hours
  crisisHours: '[2]',        // Crisis: a person on the case within this many hours
  firstMoveDays: '[30]',     // typical time to the first result moving
  movedPct: '[XX]%',         // share of clients with a result moved by firstMoveDays
  resultsHandled: '[XXX]',   // harmful results removed or moved off page one, all time
  removalRate: '[XX]%',      // of results we confirmed as eligible, share removed
};

export type GuaranteeKind = 'removal' | 'repair' | 'build' | 'protect' | 'crisis';

/** Each guarantee: the headline promise, and the terms that must sit beside it. */
export const GUARANTEES: Record<GuaranteeKind, { label: string; promise: string; terms: string }> = {
  removal: {
    label: 'Removal guarantee',
    promise: `If it qualifies for removal, it comes down, or you don't pay for it.`,
    terms: `For results we confirm in writing as eligible under the site's own rules or the law. If one isn't removed within ${N.removalDays} days, you don't pay for that item.`,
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
export const PROOF = `${N.resultsHandled} harmful results removed or moved off page one. ${N.movedPct} of clients see a result move within ${N.firstMoveDays} days.`;

/** What we still never do, shown with the guarantees: it's what makes them believable. */
export const NEVER = [
  'No fake reviews, fake takedown notices or invented court orders. Ever.',
  'Court and government records are pushed down, not deleted, and we tell you which is which before you pay.',
  'Every result we work on is named in writing, with links, before work starts.',
];
