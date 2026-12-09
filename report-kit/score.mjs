// PMB Reputation Score, method v1.2 (approved by Cody, 2 Dec 2026; v1.1 and v1.0
// approved 2 Dec and 29 Nov 2026). v1.1 added the serious-finding caps; v1.2 adds
// the legal-matter caps below (every lawsuit, court case or regulator action
// counts, not only the worst one).
// Full method and rationale: report-kit/SCORING.md. The score is computed here
// from the report's own evidence; the scanner never supplies it, so it always
// reconciles with the results shown in the report.

export const SCORING = { version: '1.2', approved_on: '2026-12-02', approved_by: 'Cody' };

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

/**
 * Search weight: plain name (and name plus place) searches count fully; checking
 * searches count half. A search limited to particular sites ("site:" court,
 * complaint or directory sweeps) is a checking search too: nobody types it, and
 * it surfaces negatives by design.
 */
/**
 * Our own sweeps: a search limited to particular sites with "site:" (court, complaint and
 * directory sweeps), or one that groups checking words with OR ("Name (scam OR fraud OR
 * ripoff)"). Nobody types these; they surface negatives by design. 8 Dec 2026: OR groups
 * added, after a trademark-advice page on one counted as same-name bad press. An OR group
 * counts only with a checking word in it, so it already weighed 0.5: scores don't change.
 */
export function isSweep(query) {
  const q = String(query);
  if (/(^|[\s(])site:/i.test(q)) return true;
  const group = q.match(/\(([^)]*\sOR\s[^)]*)\)/);
  return !!group && group[1].toLowerCase().split(/[^a-z0-9]+/).some((w) => MODIFIERS.includes(w));
}

export function queryWeight(query) {
  const q = String(query).toLowerCase();
  if (isSweep(q)) return 0.5;
  const words = q.replace(/["“”]/g, ' ').split(/[^a-z0-9]+/);
  return words.some((w) => MODIFIERS.includes(w)) ? 0.5 : 1;
}

const fold = (v) => String(v ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const esc = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The result's title or snippet shows this name ("Jordan Avery", "Jordan M. Avery", "J. Avery",
 * "Avery, Jordan"). A business name must appear whole ("Protect My Brand", or run together as
 * "protectmybrand"): "Protect Your Brand" is a phrase, not the business (8 Dec 2026).
 */
export function showsName(res, name, auditType = 'personal') {
  const parts = fold(name).split(/[^a-z0-9']+/).filter(Boolean);
  if (auditType === 'business' && parts.length > 1) {
    const text = fold(`${res.title ?? ''} ${res.snippet ?? ''} ${res.url ?? ''}`);
    const joined = parts.join('').replace(/'/g, '');
    return new RegExp(`(^|[^a-z0-9])${parts.map(esc).join('[^a-z0-9]+')}([^a-z0-9]|$)`).test(text) ||
      (joined.length >= 8 && text.includes(joined));
  }
  if (parts.length < 2) return parts.length === 1 && new RegExp(`(^|[^a-z0-9])${esc(parts[0])}([^a-z0-9]|$)`).test(fold(`${res.title ?? ''} ${res.snippet ?? ''}`));
  const first = `(?:${esc(parts[0])}|${esc(parts[0][0])}\\.)`;
  const last = esc(parts[parts.length - 1]);
  const text = fold(`${res.title ?? ''} ${res.snippet ?? ''}`);
  return new RegExp(`(^|[^a-z0-9])${first}[^a-z0-9]+([a-z]+\\.?[^a-z0-9]+)?${last}([^a-z0-9]|$)`).test(text) ||
    new RegExp(`(^|[^a-z0-9])${last},\\s*${first}([^a-z0-9]|$)`).test(text);
}

/**
 * Look-alike: bad press about someone else with the same name, where people see
 * it: an AI answer, or page one of a search for the name (plain or checking, as
 * people type it; not our site: sweeps). The page must show the name, so a
 * "Cody Bass" story is never a look-alike for "Cody Alt".
 */
export function isLookalike(res, name, auditType = 'personal') {
  if (res.match !== 'not_you' || res.classification !== 'negative') return false;
  // The scanner marks a page that never names them (or an AI Overview that only
  // repeats the search) as unrelated: it is about no one, so it is not a look-alike.
  if (res.not_you_reason === 'unrelated') return false;
  if (res.result_type === 'ai_overview') return true;
  return !isSweep(res.query) && res.position != null && res.position <= 10 && showsName(res, name, auditType);
}

const SEVERITY_MULT = { high: 1.5, medium: 1, low: 0.75, info: 1 };

// v1.2: a legal matter is a lawsuit, court case, judgment or regulator action
// (FTC, SEC, an attorney general). Each one counts. A finding that groups
// several court records counts each record.
const LEGAL = /\b(lawsuits?|litigation|sued|suing|courts?|plaintiffs?|defendants?|petitioners?|respondents?|judgm?ents?|verdicts?|consent (?:order|decree)|injunction|indict(?:ed|ment)|federal trade commission|ftc|securities and exchange commission|attorney general)\b|\bvs?\.(?=\s)/i;
const LEGAL_CAPS = { 1: 69, 2: 49 }; // three or more: 29
export function legalMatters(r) {
  const byId = new Map(r.results.map((x) => [x.id, x]));
  let n = 0;
  for (const f of r.findings) {
    if (f.severity !== 'high' && f.severity !== 'medium') continue;
    const rows = f.evidence.map((id) => byId.get(id)).filter(Boolean);
    const text = `${f.title ?? ''} ${f.summary ?? ''} ${f.label ?? ''}`;
    if (!(LEGAL.test(text) || /\bSEC\b/.test(text) || rows.some((x) => x.category === 'legal'))) continue;
    const records = new Set(rows.filter((x) => x.category === 'legal' || /\bvs?\.\s/i.test(x.title ?? '')).map((x) => x.url ?? x.id));
    n += Math.max(1, records.size);
  }
  return n;
}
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
  // An AI assistant's answer that repeats the finding counts as page one too.
  const told = new Set((r.ai_answers ?? []).flatMap((a) => a.finding_ids ?? []));
  const seen = (f) => told.has(f.id) || f.evidence.some((id) => { const x = byId.get(id); return x && x.match === 'confirmed' && pageOne(x); });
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
  // v1.2: every legal matter lowers the ceiling: one 69, two 49, three or more 29.
  const matters = legalMatters(r);
  const legalCap = matters ? (LEGAL_CAPS[matters] ?? 29) : null;
  if (legalCap != null && (cap == null || legalCap < cap)) {
    cap = legalCap;
    capReason = matters === 1
      ? 'a legal matter about you (a lawsuit, court case or regulator action) shows up when people search your name'
      : `${matters} legal matters about you (lawsuits, court cases or regulator actions) show up when people search your name`;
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
