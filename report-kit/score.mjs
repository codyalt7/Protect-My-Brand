// PMB Reputation Score, method v1.1 (approved by Cody, 2 Dec 2026; v1.0 approved
// 29 Nov 2026). v1.1 adds the serious-finding caps below.
// Full method and rationale: report-kit/SCORING.md. The score is computed here
// from the report's own evidence; the scanner never supplies it, so it always
// reconciles with the results shown in the report.

export const SCORING = { version: '1.1', approved_on: '2026-12-02', approved_by: 'Cody' };

// Words that mark a "checking" search rather than a plain name search.
export const MODIFIERS = ['review', 'reviews', 'complaint', 'complaints', 'lawsuit', 'lawsuits', 'scam', 'legit', 'fraud', 'arrest', 'arrested', 'mugshot', 'court', 'sued', 'bbb', 'ripoff', 'controversy'];
const MIN_CONFIRMED = 3;

/** Position weight: what people actually see counts most. */
export function positionWeight(res) {
  if (res.result_type === 'ai_overview') return 0.8;
  const p = res.position;
  if (p == null) return 0.5;
  if (p <= 3) return 1;
  if (p <= 6) return 0.7;
  if (p <= 10) return 0.5;
  return 0.25;
}

/** Search weight: plain name (and name plus place) searches count fully; checking searches count half. */
export function queryWeight(query) {
  const words = String(query).toLowerCase().replace(/["“”]/g, ' ').split(/[^a-z0-9]+/);
  return words.some((w) => MODIFIERS.includes(w)) ? 0.5 : 1;
}

const SEVERITY_MULT = { high: 1.5, medium: 1, low: 0.75, info: 1 };
const round1 = (n) => Math.round(n * 10) / 10;

const reputationBand = (s) => (s >= 85 ? 'Strong' : s >= 70 ? 'Good' : s >= 50 ? 'Mixed' : s >= 30 ? 'Needs attention' : 'Serious');
const visibilityBand = (s) => (s >= 70 ? 'Strong' : s >= 40 ? 'Partial' : 'Thin');

/**
 * Returns { reputation, visibility } with the inputs behind each number so the
 * report can show its working. reputation.scored is false when there are too
 * few verified results: being absent online is never scored as a risk.
 */
export function computeScore(r) {
  const confirmed = r.results.filter((x) => x.match === 'confirmed');
  const unresolved = r.results.filter((x) => x.match === 'unresolved').length;

  // Worst finding severity that cites each result.
  const sev = new Map();
  const order = { high: 3, medium: 2, low: 1, info: 0 };
  for (const f of r.findings) for (const id of f.evidence) if (!sev.has(id) || order[f.severity] > order[sev.get(id)]) sev.set(id, f.severity);

  // ---- Reputation: 100 minus the weighted share of what people see that is negative.
  let total = 0;
  let negative = 0;
  for (const x of confirmed) {
    const w = positionWeight(x) * queryWeight(x.query);
    total += w;
    if (x.classification === 'negative') negative += w * (SEVERITY_MULT[sev.get(x.id)] ?? 1);
  }
  const share = total ? Math.min(1, negative / total) : 0;
  const repScored = confirmed.length >= MIN_CONFIRMED;
  const formula = repScored ? Math.round(100 * (1 - share)) : null;

  // ---- v1.1 caps: a serious finding people actually see sets a ceiling, so many
  // neutral pages can't average it away. "Page one" is positions 1-10 of a plain
  // name search (name, name plus place, workplace or handle) or an AI answer.
  const byId = new Map(r.results.map((x) => [x.id, x]));
  const pageOne = (x) => x.result_type === 'ai_overview' || (queryWeight(x.query) === 1 && x.position != null && x.position <= 10);
  const seen = (f) => f.evidence.some((id) => { const x = byId.get(id); return x && x.match === 'confirmed' && pageOne(x); });
  const highs = r.findings.filter((f) => f.severity === 'high');
  const highsSeen = highs.filter(seen).length;
  const mediumsSeen = r.findings.filter((f) => f.severity === 'medium' && seen(f)).length;
  let cap = null;
  let capReason = '';
  if (highsSeen) {
    cap = 49;
    capReason = highsSeen === 1 ? 'a serious finding shows on page one of a search for your name' : `${highsSeen} serious findings show on page one of a search for your name`;
  } else if (highs.length || mediumsSeen) {
    cap = 84;
    capReason = highs.length ? 'a serious finding shows when people search your name with words like scam or lawsuit' : 'a negative finding shows on page one of a search for your name';
  }
  const repValue = repScored ? (cap != null ? Math.min(formula, cap) : formula) : null;
  const capped = repScored && cap != null && cap < formula;
  const unresolvedShare = unresolved / Math.max(1, confirmed.length + unresolved);
  const confidence = confirmed.length >= 8 && unresolvedShare <= 0.15 ? 'High' : confirmed.length >= 4 && unresolvedShare <= 0.3 ? 'Medium' : 'Low';

  // ---- Visibility: how much of what people find is accurate and the subject's own.
  const rows = r.snapshot.rows.map((id) => r.results.find((x) => x.id === id)).filter(Boolean);
  const top = rows.filter((x) => x.result_type === 'ai_overview' || x.position == null || x.position <= 5);
  const owned = top.filter((x) => x.match === 'confirmed' && x.owned).length;
  const ownedPts = top.length ? (40 * owned) / top.length : 0;
  const PRESENCE = { found: 1, incomplete: 0.5, outdated: 0.5, inconsistent: 0.5, missing: 0 };
  const assets = (r.presence ?? []).filter((p) => p.status in PRESENCE);
  const presencePts = assets.length ? (40 * assets.reduce((s, p) => s + PRESENCE[p.status], 0)) / assets.length : null;
  const GBP = { found: 20, incomplete: 10, duplicate: 10, unclaimed_verified: 0, missing: 0 };
  const gbpApplies = r.subject.audit_type === 'business' && r.business_profile && r.business_profile.status in GBP;
  const gbpPts = gbpApplies ? GBP[r.business_profile.status] : null;
  const earned = ownedPts + (presencePts ?? 0) + (gbpPts ?? 0);
  const possible = 40 + (presencePts == null ? 0 : 40) + (gbpPts == null ? 0 : 20);
  const visValue = Math.round((100 * earned) / possible);

  return {
    version: SCORING.version,
    approved_on: SCORING.approved_on,
    reputation: {
      scored: repScored,
      value: repValue,
      band: repScored ? reputationBand(repValue) : 'Not scored',
      confidence: repScored ? confidence : '',
      negative_share: Math.round(share * 100),
      formula,
      capped,
      cap: capped ? cap : null,
      cap_reason: capped ? capReason : '',
      confirmed: confirmed.length,
      negatives: confirmed.filter((x) => x.classification === 'negative').length,
      weighted_total: round1(total),
      weighted_negative: round1(negative),
    },
    visibility: {
      value: visValue,
      band: visibilityBand(visValue),
      owned,
      shown: top.length,
      owned_pts: Math.round(ownedPts),
      presence_found: assets.filter((p) => p.status === 'found').length,
      presence_total: assets.length,
      presence_pts: presencePts == null ? null : Math.round(presencePts),
      gbp_pts: gbpPts,
      earned: Math.round(earned),
      possible,
    },
  };
}
