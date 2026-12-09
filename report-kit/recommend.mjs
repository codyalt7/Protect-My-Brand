// PMB plan selection rules v1.3 (v1.3 adds R0: a business with no Google Business Profile). Full rules and rationale: report-kit/PLAN-RULES.md.
// Picks the plan we recommend from the report's own evidence, the same way for
// every audit, and says why in plain words. A strategist can override the pick
// with a written reason (engagement.plan_name + engagement.override_reason).

import { computeScore, isLookalike } from './score.mjs';

export const RULES_VERSION = '1.4';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const pageOne = (x) => x.result_type === 'ai_overview' || (x.position != null && x.position <= 10);

/** The evidence the rules read, computed from the report. */
export function signals(r) {
  const confirmed = r.results.filter((x) => x.match === 'confirmed');
  const negatives = confirmed.filter((x) => x.classification === 'negative');
  const onPageOne = negatives.filter(pageOne);
  const negPages = new Set(onPageOne.map((x) => x.url ?? x.id)).size;
  const offPageOnly = negatives.length > 0 && onPageOne.length === 0;
  const rows = r.snapshot.rows.map((id) => r.results.find((x) => x.id === id)).filter(Boolean);
  const top3 = rows.filter((x) => x.match === 'confirmed' && x.classification === 'negative' && (x.result_type === 'ai_overview' || (x.position != null && x.position <= 3))).length;
  const high = r.findings.filter((f) => f.severity === 'high').length;
  const crisis = r.findings.filter((f) => f.route === 'crisis');
  const unresolved = r.results.filter((x) => x.match === 'unresolved').length;
  const unresolvedNeg = r.results.filter((x) => x.match === 'unresolved' && x.classification === 'negative').length;
  const missing = (r.presence ?? []).filter((p) => ['missing', 'inconsistent', 'outdated', 'incomplete'].includes(p.status)).length;
  // Look-alikes: bad press about someone else with the same name, on page one for a
  // search of this person's name. Never counted as theirs; a reason to outrank it.
  const lookalikeRows = r.results.filter((x) => isLookalike(x, r.subject.name, r.subject.audit_type));
  const lookalikes = new Set(lookalikeRows.map((x) => x.url ?? x.id)).size;
  const lookalikeTop3 = lookalikeRows.some((x) => x.result_type === 'ai_overview' || (x.position != null && x.position <= 3));
  const score = computeScore(r);
  return {
    confirmed: confirmed.length, negatives: negatives.length, negPages, offPageOnly, top3, high, crisis: crisis.length,
    crisisIds: crisis.map((f) => f.id), unresolved, unresolvedNeg, missing, gbpMissing: r.subject.audit_type === 'business' && ['missing', 'unclaimed_verified'].includes(r.business_profile?.status),
    gbpStatus: r.subject.audit_type === 'business' ? r.business_profile?.status ?? null : null,
    // v1.4: a listing that is live but incomplete (no website or phone) or duplicated is a presence gap too.
    gbpGap: r.subject.audit_type === 'business' && ['incomplete', 'duplicate'].includes(r.business_profile?.status),
    visibility: score.visibility.value, reputation: score.reputation.value,
    negFindingIds: r.findings.filter((f) => f.route === 'repair' && f.severity !== 'info').map((f) => f.id),
    privateCase: !!r.plan.private_candidate, ownerBusiness: !!r.plan.owner_business_candidate,
    lookalikes, lookalikeTop3,
  };
}

/**
 * Returns { rule, plan, reason, finding_ids } or { rule: 'clarify', plan: null, reason }.
 */
export function recommendPlan(r) {
  const s = signals(r);
  const serious = s.high ? `, ${s.high} of them serious` : '';
  const pages = plural(s.negPages, 'negative page', 'different negative pages');
  const nm = r.subject.audit_type === 'business' ? 'your business name' : 'your name';

  // R0. A business with no Google Business Profile, or one Google marks as not
  // claimed, and nothing negative to deal with: getting found comes first (rules
  // v1.3, Cody, 8 Dec 2026). It comes before R1 because the lookup is its own
  // check (the business name in its city, or its website), not one of the results
  // waiting to be confirmed.
  if (s.gbpMissing && !s.crisis && !s.negatives && !s.unresolvedNeg) {
    const what = s.gbpStatus === 'unclaimed_verified'
      ? 'Google shows your business listing as not claimed, so you don’t control what it says and anyone can suggest changes to it.'
      : 'No Google Business Profile came up for your business, so it doesn’t show on Google Maps or in Google’s local results.';
    return { rule: 'R0', plan: 'Get Found on Google + AI', reason: `${what} Get Found on Google + AI ${s.gbpStatus === 'unclaimed_verified' ? 'claims and verifies it' : 'sets it up and verifies it'}, lists you on Bing Places and Apple Business Connect, and gets your website ready for AI search. One payment, no monthly fee.` };
  }
  // R1. Identity first: too little is confirmed to recommend paid work.
  if (s.confirmed < 3 && s.unresolved >= s.confirmed) {
    return { rule: 'R1', plan: null, reason: `${s.confirmed === 0 ? 'No results could be confirmed as yours yet' : `Only ${plural(s.confirmed, 'result', 'results')} could be confirmed as yours`}${s.unresolved ? `, and ${plural(s.unresolved, 'is', 'are')} unresolved` : ''}. We confirm what is yours on a call before recommending any plan.` };
  }
  // R2. An urgent, spreading issue goes to a person first.
  if (s.crisis) {
    return { rule: 'R2', plan: 'Crisis', reason: 'A finding is urgent and still spreading. Crisis starts with a person triaging it, then a scoped response; legal questions go to counsel.', finding_ids: s.crisisIds };
  }
  // R3. High-profile or multi-name cases are flagged by the analyst.
  if (s.privateCase && s.negatives) {
    return { rule: 'R3', plan: 'Repair Private', reason: `This is a high-profile or multi-name case with ${pages} on page one. Repair Private is scoped in writing after a consult call.`, finding_ids: s.negFindingIds };
  }
  // R4. The owner's name and the business both need work.
  if (s.ownerBusiness && s.negatives) {
    return { rule: 'R4', plan: 'Owner + Business', reason: `Your own name and your business both appear in what people find, with ${pages} on page one${serious}. Owner + Business repairs and watches both names in one plan.`, finding_ids: s.negFindingIds };
  }
  // R5–R8. Repair, sized by how much harmful content sits on page one.
  if (s.negatives) {
    if (s.negPages >= 6 || s.high >= 3) return { rule: 'R5', plan: 'Repair Intensive', reason: `${pages[0].toUpperCase()}${pages.slice(1)} are on page one${serious}. That needs the tightest review cadence and the widest set of searches.`, finding_ids: s.negFindingIds };
    if (s.negPages >= 4 || s.high >= 2) return { rule: 'R6', plan: 'Repair Plus', reason: `${pages[0].toUpperCase()}${pages.slice(1)} are on page one${serious}, across several searches. Repair Plus covers wider search terms and builds more assets to compete.`, finding_ids: s.negFindingIds };
    if (s.negPages >= 2 || s.high >= 1 || s.top3 >= 1) {
      const where = s.top3 ? ` ${s.top3 === 1 ? 'One sits' : `${s.top3} sit`} in the top three results for ${nm}.` : '';
      return { rule: 'R7', plan: 'Repair Core', reason: `${pages[0].toUpperCase()}${pages.slice(1)} ${s.negPages === 1 ? 'is' : 'are'} on page one${serious}.${where} Repair Core handles removal requests where they qualify and suppression where they do not, with monthly progress reports.`, finding_ids: s.negFindingIds };
    }
    if (s.offPageOnly) return { rule: 'R8a', plan: 'Repair Intro', reason: 'The negative results we found are past page one. Repair Intro keeps them there and builds positive results, with no setup fee.', finding_ids: s.negFindingIds };
    return { rule: 'R8b', plan: 'Repair Core', reason: 'One negative result is on page one, below the top three. Anything harmful on page one needs Repair Core: removal requests where they qualify and suppression where they do not, with monthly progress reports.', finding_ids: s.negFindingIds };
  }
  // R9a. Nothing harmful about them, but someone else's bad press shows up for their
  // name. It can't be removed by them (it isn't about them); pages that are clearly
  // theirs can outrank it.
  if (s.lookalikes) {
    const other = r.subject.audit_type === 'business' ? 'a different business with your name' : 'a different person with your name';
    const where = s.lookalikeTop3 ? ' One is in the top three.' : '';
    const pro = s.lookalikes >= 2 || s.lookalikeTop3;
    return { rule: 'R9a', plan: pro ? 'Build Pro' : 'Build Starter', reason: `Nothing harmful about you was found, but ${plural(s.lookalikes, 'negative page', 'negative pages')} about ${other} ${s.lookalikes === 1 ? 'is' : 'are'} on page one when people search ${nm}.${where} People can mistake it for you. ${pro ? 'Build Pro' : 'Build Starter'} builds pages and profiles that are clearly yours, so they show up first.` };
  }
  // R9. Clean but thin: build what is missing.
  if (s.visibility < 40 || (s.visibility < 70 && (s.missing > 0 || s.gbpGap))) {
    const gbp = s.gbpMissing ? 'no Google Business Profile' : s.gbpStatus === 'incomplete' ? 'an incomplete Google Business Profile' : s.gbpStatus === 'duplicate' ? 'more than one Google Business Profile' : '';
    const gaps = [gbp, s.missing ? plural(s.missing, 'key profile or listing missing or out of date', 'key profiles or listings missing or out of date') : ''].filter(Boolean).join(' and ');
    return { rule: 'R9', plan: 'Build Starter', reason: `Nothing negative was found, but your presence is thin (Visibility ${s.visibility}/100${gaps ? `, with ${gaps}` : ''}). Build Starter puts the basics in place.` };
  }
  // R10. Clean and strong: no work needed; Protect is optional.
  // "Strong" only when Visibility is 70 or more; below that, the key profiles are in place.
  const presence = s.visibility >= 70 ? 'your presence is strong' : 'your key profiles and listings are in place';
  return { rule: 'R10', plan: 'Protect Managed', optional: true, reason: `Nothing negative was found and ${presence} (Visibility ${s.visibility}/100). No work is needed. Protect is optional, to catch a new issue the day it appears.` };
}
