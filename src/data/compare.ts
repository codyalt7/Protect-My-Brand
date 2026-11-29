/**
 * Deliverables benchmark for /compare (Final Handoff §10, Competitive Strategy Update §01–02).
 *
 * Rules:
 * - Every known cell records its source URL and the date it was checked.
 * - `null` renders as "Unknown". Unknown means "not confirmed from public pages",
 *   never "the firm lacks it". Absence of evidence is not evidence of absence.
 * - `recheck: true` marks figures carried forward from the build brief (28 Nov 2026)
 *   that have not been re-verified on the live page. `pending` marks PMB claims
 *   that need Branden to confirm against a consented staging report.
 * - /compare cannot be published (DECISIONS.publishCompare) while any cell is
 *   `recheck` or `pending`, or any check is older than 45 days. scripts/check-copy.mjs
 *   enforces this.
 * - No superiority or speed claims. Prices only where scope is stated.
 */
import { DECISIONS } from '../config/site';

export type Cell = {
  text: string;
  note?: string;
  source?: string;
  checked?: string; // YYYY-MM-DD
  recheck?: boolean;
  pending?: string;
} | null;

export type Row = { label: string; pros: Cell; x: Cell; pmb: Cell };

const PROS = 'https://reputationpros.com/';
const X = 'https://www.reputationx.com/pricing';
const BRIEF_CHECK = '2026-11-28';
const SITE_SRC = 'https://www.protectmybrand.com/';

export const COMPETITORS = [
  { key: 'pros', name: 'Reputation Pros', url: PROS },
  { key: 'x', name: 'Reputation X', url: X },
] as const;

export const ROWS: Row[] = [
  {
    label: 'Free first step',
    pros: { text: 'Free 30-minute consultation', source: PROS, checked: BRIEF_CHECK, recheck: true },
    x: { text: 'Free assessment and tools', source: X, checked: BRIEF_CHECK, recheck: true },
    pmb: { text: 'Free audit, emailed as a private report', note: 'No sales call required', source: SITE_SRC, checked: BRIEF_CHECK },
  },
  {
    label: 'Report lists actual results with source links',
    pros: null,
    x: null,
    pmb: { text: 'Yes', source: SITE_SRC, checked: BRIEF_CHECK, pending: 'Branden: confirm against a consented staging report' },
  },
  {
    label: 'Observed search positions',
    pros: null,
    x: null,
    pmb: { text: 'Where measured', source: SITE_SRC, checked: BRIEF_CHECK, pending: 'Branden: confirm ranks are captured' },
  },
  {
    label: 'Same-name matches separated',
    pros: null,
    x: null,
    pmb: { text: 'Matches verified before findings are shown', source: SITE_SRC, checked: BRIEF_CHECK },
  },
  {
    label: 'Positive and neutral findings, not only negative',
    pros: null,
    x: null,
    pmb: { text: 'Yes', source: SITE_SRC, checked: BRIEF_CHECK, pending: 'Branden: confirm the report includes them' },
  },
  {
    label: 'Business Profile eligibility checked before setup',
    pros: null,
    x: null,
    pmb: { text: 'Yes, in Build', source: `${SITE_SRC}services/build-visibility`, checked: BRIEF_CHECK },
  },
  {
    label: 'Individuals and businesses',
    pros: { text: 'Personal and corporate work described', source: PROS, checked: BRIEF_CHECK, recheck: true },
    x: { text: 'Personal, executive, and enterprise work described', source: X, checked: BRIEF_CHECK, recheck: true },
    pmb: { text: 'Both', note: 'One subject per audit', source: SITE_SRC, checked: BRIEF_CHECK },
  },
  {
    label: 'AI-answer work',
    pros: { text: 'AI services described', source: PROS, checked: BRIEF_CHECK, recheck: true },
    x: { text: 'Managed AI services described', source: X, checked: BRIEF_CHECK, recheck: true },
    pmb: { text: 'AI-answer monitoring in Protect', note: 'Not part of the free audit', source: `${SITE_SRC}services/reputation-monitoring`, checked: BRIEF_CHECK },
  },
  {
    label: 'Ongoing monitoring',
    pros: null,
    x: { text: 'Ongoing protection from $2,000/mo', note: 'After a campaign', source: X, checked: BRIEF_CHECK, recheck: true },
    pmb: { text: 'Protect plans', note: 'Quoted after your audit', source: `${SITE_SRC}services/reputation-monitoring`, checked: BRIEF_CHECK },
  },
  {
    label: 'Published starting price for repair',
    pros: { text: '$3,000/mo', note: 'Essential: 2 search terms', source: PROS, checked: BRIEF_CHECK, recheck: true },
    x: { text: 'From $3,000/mo', note: 'Targeted Suppression: 1–2 results; sample investment', source: X, checked: BRIEF_CHECK, recheck: true },
    pmb: DECISIONS.showPrices
      ? { text: '$2,250/mo', note: 'Repair Core. Scope is not necessarily equivalent', source: SITE_SRC, checked: BRIEF_CHECK, pending: 'Cody: define deliverable quantities before comparing' }
      : { text: 'Quoted after your audit', source: SITE_SRC, checked: BRIEF_CHECK },
  },
  {
    label: 'Contract terms',
    pros: { text: 'Publishes “no setup fees” and “cancel anytime”', source: PROS, checked: BRIEF_CHECK, recheck: true },
    x: { text: 'Says it does not lock clients into long-term contracts', source: X, checked: BRIEF_CHECK, recheck: true },
    pmb: { text: 'Month to month', note: DECISIONS.cancelAnytime ? 'Cancel anytime' : undefined, source: SITE_SRC, checked: BRIEF_CHECK },
  },
];

/** Problems that block publishing /compare. Empty array = publishable. */
export function compareBlockers(today = new Date()): string[] {
  const problems: string[] = [];
  const maxAgeDays = 45;
  for (const row of ROWS) {
    for (const [who, cell] of [['Reputation Pros', row.pros], ['Reputation X', row.x], ['Protect My Brand', row.pmb]] as const) {
      if (!cell) continue;
      if (!cell.source || !cell.checked) problems.push(`${row.label} / ${who}: missing source or date`);
      if (cell.recheck) problems.push(`${row.label} / ${who}: re-verify on the live page`);
      if (cell.pending) problems.push(`${row.label} / ${who}: ${cell.pending}`);
      if (cell.checked) {
        const age = (today.getTime() - new Date(cell.checked).getTime()) / 86_400_000;
        if (age > maxAgeDays) problems.push(`${row.label} / ${who}: checked ${cell.checked}, older than ${maxAgeDays} days`);
      }
    }
  }
  return problems;
}
