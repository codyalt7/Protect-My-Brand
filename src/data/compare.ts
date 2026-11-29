/**
 * Competitor comparison data: the homepage chart and the full /compare page.
 * (Final Handoff §10, Competitive Strategy Update §01–02; competitor selection
 * rationale in docs/research/competitor-selection.md.)
 *
 * Rules:
 * - Every known cell records its source URL and the date it was checked live.
 * - `null` renders as "Unknown": "not confirmed from public pages", never
 *   "the firm lacks it". Absence of evidence is not evidence of absence.
 * - `recheck` = carried forward, not re-verified live. `pending` = a PMB claim
 *   that Branden must confirm against a consented staging report.
 * - The HOMEPAGE chart uses only rows marked `home`, and renders only when
 *   every cell in those rows is known, sourced, verified, and fresh (no
 *   "Unknown" column next to ours: that would imply superiority).
 * - /compare publishes only when DECISIONS.publishCompare is on AND there are
 *   no recheck/pending/stale cells (the build fails otherwise).
 * - No superiority or speed claims. Prices only with the scope the firm states.
 */
import { DECISIONS } from '../config/site';

export type Cell = {
  text: string;
  note?: string;
  source?: string;
  checked?: string; // YYYY-MM-DD, live check
  recheck?: boolean;
  pending?: string;
} | null;

export const COMPETITORS = [
  { key: 'pros', name: 'Reputation Pros', url: 'https://reputationpros.com/' },
  { key: 'x', name: 'Reputation X', url: 'https://www.reputationx.com/' },
  { key: 'rd', name: 'ReputationDefender', url: 'https://www.reputationdefender.com/' },
] as const;
export type CompetitorKey = (typeof COMPETITORS)[number]['key'];

export type Row = { label: string; home?: boolean } & Record<CompetitorKey | 'pmb', Cell>;

const LIVE = '2026-11-29';
const SRC = {
  pros: 'https://reputationpros.com/',
  prosPricing: 'https://reputationpros.com/pricing/',
  x: 'https://www.reputationx.com/',
  xPricing: 'https://www.reputationx.com/pricing',
  rd: 'https://www.reputationdefender.com/',
  rdCard: 'https://www.reputationdefender.com/report-card',
  rdSolutions: 'https://www.reputationdefender.com/solutions',
  pmb: 'https://www.protectmybrand.com/',
  pmbScan: 'https://www.protectmybrand.com/free-scan',
};

export const ROWS: Row[] = [
  {
    label: 'Free first step',
    home: true,
    pros: { text: 'Free 30-minute assessment', note: 'Consultation; a free audit is offered on its pricing page', source: SRC.pros, checked: LIVE },
    x: { text: 'Free assessment', note: 'Plus a free 0–100 RepuScore tool', source: SRC.x, checked: LIVE },
    rd: { text: 'Free instant Report Card', note: 'Plus a free consultation call', source: SRC.rdCard, checked: LIVE },
    pmb: { text: 'Free audit, emailed as a private report', note: 'No sales call required', source: SRC.pmbScan, checked: LIVE },
  },
  {
    label: 'How the free check treats results',
    home: true,
    pros: { text: 'Team reviews what shows up for your name', note: 'Then recommends a plan', source: SRC.prosPricing, checked: LIVE },
    x: { text: 'Grades results, reviews and sentiment', note: 'One score from 0 to 100', source: SRC.x, checked: LIVE },
    rd: { text: 'AI grades results by impact', note: 'Based on a name, not a person; you mark same-name results', source: SRC.rdCard, checked: LIVE },
    pmb: { text: 'Verifies which results are really you', note: 'Same-name matches kept separate', source: SRC.pmbScan, checked: LIVE },
  },
  {
    label: 'Who it serves',
    home: true,
    pros: { text: 'Individuals and businesses', source: SRC.pros, checked: LIVE },
    x: { text: 'Executives, companies, brands, public figures', source: SRC.x, checked: LIVE },
    rd: { text: 'Personal, executive, and business', source: SRC.rd, checked: LIVE },
    pmb: { text: 'Individuals and businesses', source: SRC.pmb, checked: LIVE },
  },
  {
    label: 'Published starting price',
    home: true,
    pros: { text: '$3,000/mo', note: 'Foundation plan: 2 search terms', source: SRC.prosPricing, checked: LIVE },
    x: { text: 'From $3,000/mo', note: 'Targeted Suppression; described as a sample investment', source: SRC.xPricing, checked: LIVE },
    rd: { text: 'Not listed on its site', note: 'Free consultation', source: SRC.rdSolutions, checked: LIVE },
    pmb: DECISIONS.showPrices
      ? { text: '$2,250/mo', note: 'Repair Core; scope is not necessarily equivalent', source: SRC.pmb, checked: LIVE, pending: 'Cody: define deliverable quantities before comparing' }
      : { text: 'Quoted after your audit', note: 'In writing, before you pay', source: SRC.pmb, checked: LIVE },
  },
  {
    label: 'Contract terms',
    pros: { text: 'Month to month', note: '30 days’ written notice to cancel', source: SRC.prosPricing, checked: LIVE },
    x: { text: 'No long-term contracts', note: 'Typical engagement 6 to 12 months', source: SRC.xPricing, checked: LIVE },
    rd: null,
    pmb: { text: 'Month to month', note: DECISIONS.cancelAnytime ? 'Cancel anytime' : undefined, source: SRC.pmb, checked: LIVE },
  },
  {
    label: 'AI-answer work',
    pros: { text: 'AI reputation services listed', source: SRC.pros, checked: LIVE },
    x: { text: 'AI search (GEO) and AI misinformation services', note: 'AI monitoring from $2,000/mo', source: SRC.xPricing, checked: LIVE },
    rd: null,
    pmb: { text: 'AI-answer monitoring in Protect', note: 'Not part of the free audit', source: `${SRC.pmb}services/reputation-monitoring`, checked: LIVE },
  },
  {
    label: 'Ongoing monitoring',
    pros: null,
    x: { text: 'Ongoing protection from $2,000/mo', note: 'After a campaign', source: SRC.xPricing, checked: LIVE },
    rd: { text: 'Ongoing privacy scans', note: 'People-search sites', source: SRC.rdSolutions, checked: LIVE },
    pmb: { text: 'Protect plans', note: 'Quoted after your audit', source: `${SRC.pmb}services/reputation-monitoring`, checked: LIVE },
  },
  {
    label: 'Report lists actual results with source links',
    pros: null,
    x: null,
    rd: null,
    pmb: { text: 'Yes', source: SRC.pmbScan, checked: LIVE, pending: 'Branden: confirm against a consented staging report' },
  },
  {
    label: 'Positive and neutral findings, not only negative',
    pros: null,
    x: null,
    rd: null,
    pmb: { text: 'Yes', source: SRC.pmbScan, checked: LIVE, pending: 'Branden: confirm the report includes them' },
  },
  {
    label: 'Business Profile eligibility checked before setup',
    pros: null,
    x: null,
    rd: null,
    pmb: { text: 'Yes, in Build', source: `${SRC.pmb}services/build-visibility`, checked: LIVE },
  },
];

const MAX_AGE_DAYS = 45;
const cellsOf = (row: Row) => [...COMPETITORS.map((c) => [c.name, row[c.key]] as const), ['Protect My Brand', row.pmb] as const];

function cellProblems(row: Row, today: Date, requireKnown: boolean): string[] {
  const problems: string[] = [];
  for (const [who, cell] of cellsOf(row)) {
    if (!cell) {
      if (requireKnown) problems.push(`${row.label} / ${who}: unknown`);
      continue;
    }
    if (!cell.source || !cell.checked) problems.push(`${row.label} / ${who}: missing source or date`);
    if (cell.recheck) problems.push(`${row.label} / ${who}: re-verify on the live page`);
    if (cell.pending) problems.push(`${row.label} / ${who}: ${cell.pending}`);
    if (cell.checked && (today.getTime() - new Date(cell.checked).getTime()) / 86_400_000 > MAX_AGE_DAYS) {
      problems.push(`${row.label} / ${who}: checked ${cell.checked}, older than ${MAX_AGE_DAYS} days`);
    }
  }
  return problems;
}

/** Problems that block publishing the full /compare page. */
export function compareBlockers(today = new Date()): string[] {
  return ROWS.flatMap((row) => cellProblems(row, today, false));
}

export const HOME_ROWS = ROWS.filter((row) => row.home);

/** Problems that keep the homepage chart hidden (every cell must be known and fresh). */
export function homeCompareBlockers(today = new Date()): string[] {
  return HOME_ROWS.flatMap((row) => cellProblems(row, today, true));
}

/** Latest live-check date across competitor cells in the given rows. */
export function lastChecked(rows: Row[] = ROWS): string {
  const dates = rows.flatMap((row) => COMPETITORS.map((c) => row[c.key]?.checked).filter(Boolean) as string[]);
  return dates.sort().at(-1) ?? '';
}
