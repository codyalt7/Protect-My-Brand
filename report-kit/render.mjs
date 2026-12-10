#!/usr/bin/env node
// ProtectMyBrand report kit: validate an audit report, then render the PDF
// report, the report email (HTML + text) and the confirmation email.
//
//   node report-kit/render.mjs report  <report.json>  [--out dir] [--pdf] [--view] [--strict] [--plans plans.json] [--report-url URL --report-expires TEXT]
//   node report-kit/render.mjs confirm <confirm.json> [--out dir] [--strict]
//
// Library use: import { loadPlans, validateReport, buildReportView, renderReport, renderConfirm } from './render.mjs'.
// Templates are logic-less Mustache, so a Python backend can render the same
// files with `chevron` from the view this module builds (see README).

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Mustache from 'mustache';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import juice from 'juice';
import { computeScore, queryWeight, isLookalike } from './score.mjs';
import { recommendPlan, RULES_VERSION, signals } from './recommend.mjs';
import { withScreenLayout } from './screen.mjs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
/** Playwright may be installed in the project, globally (NODE_PATH) or in /opt/node-tools. */
function loadPlaywright() {
  for (const id of ['playwright', '/opt/node-tools/node_modules/playwright']) {
    try { return require(id); } catch {}
  }
  throw new Error('Playwright is needed for --pdf: npm install playwright');
}

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const read = (p) => readFileSync(join(HERE, p), 'utf8');
const SCHEMA = JSON.parse(read('schema/audit-report.schema.json'));
export const CONFIG = JSON.parse(read('config.json'));

// ---------- Labels ----------
const SEVERITY = { high: 'High', medium: 'Medium', low: 'Low', info: 'Note' };
const SEVERITY_ORDER = { high: 0, medium: 1, low: 2, info: 3 };
const ROUTE = { repair: 'Repair', build: 'Build', protect: 'Protect', crisis: 'Crisis', none: 'No action needed', clarify: 'Clarify identity first' };
const CATEGORY = {
  news: 'News and articles', official: 'Official websites', profiles_social: 'Professional and social profiles',
  reviews_complaints: 'Reviews and complaints', legal: 'Court and legal mentions', forums: 'Forums', explicit: 'Explicit content (checked discreetly)', ai: 'AI answers', other: 'Other results',
};
const COVERAGE = { found: 'Found', none_found: 'None found in checked scope', unverified: 'Unverified', not_applicable: 'Not applicable', not_checked: 'Not checked' };
const PRESENCE = { found: 'Found', missing: 'Missing', incomplete: 'Incomplete', outdated: 'Outdated', inconsistent: 'Inconsistent', unknown: 'Unknown' };
// A site or profile that exists (AI answers cite it, or the customer gave it) but did not
// show up in the Google searches: in place, but not what people find (8 Dec 2026).
const notRanking = (p) => p.status === 'found' && (p.ranking === false || /did not show up in/i.test(p.note ?? ''));
const PROFILE = {
  found: 'Listing found', missing: 'No listing found', unclaimed_verified: 'Unclaimed (verified)', incomplete: 'Incomplete listing',
  duplicate: 'Duplicate listings', unknown: 'Status unknown', not_eligible: 'Not eligible', not_checked: 'Not checked',
};
const PROFILE_CLASS = { found: 'found', missing: 'missing', unclaimed_verified: 'incomplete', incomplete: 'incomplete', duplicate: 'inconsistent', unknown: 'unknown', not_eligible: 'not_applicable', not_checked: 'not_checked' };
const ELIGIBILITY = { eligible: 'Eligible for a Business Profile', not_eligible: 'Not eligible for a Business Profile', check_needed: 'Eligibility to confirm before setup' };
const ASSESSMENT = { accurate: 'Accurate', outdated: 'Outdated', inaccurate: 'Inaccurate', unsupported: 'Unsupported claim', mixed: 'Mixed', not_assessed: 'Not assessed' };
const MATCH = { confirmed: 'Yours', not_you: 'Not you', unresolved: 'Unresolved' };
const REMOVAL = {
  may_qualify: ['May qualify for removal', 'rm-yes'],
  can_update: ['Can be corrected or updated', 'rm-yes'],
  not_removable: ["Can't be removed; can be pushed down", 'rm-no'],
  unknown: ['Removal to be assessed', 'rm-maybe'],
};
const DEVICE = { desktop: 'Desktop', mobile: 'Mobile' };

// The report may be hard-hitting (Cody, 29 Nov 2026), but never false: no fake
// deadlines or countdowns, no removal promises, no guarantees, no claims of control.
const BANNED = ['act now', 'last chance', 'countdown', 'before it is too late', "before it's too late", 'expires tonight', 'only today',
  'we bury', 'bury it', 'we will get it taken down', 'we will remove', 'we can remove anything', 'we control google', 'guaranteed removal', 'guaranteed ranking', 'guarantee'];

// ---------- Helpers ----------
const fmt = (iso, opts) => (iso ? new Intl.DateTimeFormat('en-US', { timeZone: CONFIG.timezone, ...opts }).format(new Date(iso)) : '');
const dateLabel = (iso) => fmt(iso, { month: 'short', day: 'numeric', year: 'numeric' });
const dateTimeLabel = (iso) => fmt(iso, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
const shortTime = (iso) => fmt(iso, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
const dayLabel = (d) => (d ? new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${d}T12:00:00Z`)) : '');
const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
// A result's site. A Google redirect link (google.com/goto?url=...) the scanner
// could not resolve carries the real site as publisher: show that, not
// google.com (10 Dec 2026: "Terms of Use" was listed under google.com).
const GOOGLE_REDIRECT = /^https?:\/\/(?:www\.)?google\.[a-z.]+\/(?:goto|url)\?/i;
const rowHost = (res) => {
  const site = String(res?.publisher ?? '').trim().toLowerCase().replace(/^www\./, '');
  if (GOOGLE_REDIRECT.test(res?.url ?? '') && /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(site) && !/(?:^|\.)google\.[a-z.]+$/.test(site)) return site;
  return res?.url ? host(res.url) : '';
};
const urlDisplay = (url) => {
  try {
    const u = new URL(url);
    const s = (u.hostname.replace(/^www\./, '') + u.pathname).replace(/\/$/, '');
    return s.length > 52 ? `${s.slice(0, 50)}…` : s;
  } catch { return url; }
};
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const listText = (items) => items.join('; ');

// ---------- Presentation: the scanner's words, made readable ----------
const titleWords = (s) => s.replace(/(^|[\s\-'’(])([a-z])/g, (m, p, c) => p + c.toUpperCase());
/** "branden condy" or "BRANDEN CONDY" -> "Branden Condy"; mixed case is kept as typed. */
export const displayName = (s) => { const t = String(s ?? '').trim(); return t && (t === t.toLowerCase() || t === t.toUpperCase()) ? titleWords(t.toLowerCase()) : t; };
const displayPlace = (s) => String(s ?? '').split(',').map((part) => { const t = part.trim(); return /^[A-Za-z]{2}$/.test(t) ? t.toUpperCase() : displayName(t); }).filter(Boolean).join(', ');
/** AI answers arrive as markdown, with images, footnote links and Google's highlight markers. */
export function cleanAiText(s) {
  return wholeSentences(String(s ?? '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\(\s*\[[^\]]*\]\(https?:[^)]*\)\s*\)/g, '')
    .replace(/\[\[?\d+\]?\]\(https?:[^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\(https?:[^)]*\)/g, '$1')
    .replace(/\[\d+\]/g, '')
    .replace(/\[Highlight (?:start|end)\]/gi, '')
    .replace(/\[[^\]]*\]\([^)]*$/g, '')
    .replace(/\[\s*\]/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\*\*|__|`/g, '')
    .replace(/(^|\s)#{1,6}\s+/g, '$1')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim());
}
/** A cut-off excerpt ("- Other review…") ends at its last full sentence instead (9 Dec 2026). */
function wholeSentences(t) {
  if (!/(?:…|\.{3})$/.test(t)) return t;
  const body = t.replace(/\s*(?:…|\.{3})$/, '');
  let end = -1;
  for (const m of body.matchAll(/[.!?]["”’)]?(?=\s|$)/g)) end = m.index + m[0].length;
  return end >= body.length * 0.4 ? body.slice(0, end) : t;
}
/** A search named in a sentence: the readable words, and the sites it was limited to (9 Dec 2026:
 * a terms page found by a Glassdoor/Indeed search read as #2 for the plain name). */
const searchFor = (q) => {
  const sites = [...String(q ?? '').matchAll(/site:([^\s)]+)/gi)].map((m) => m[1].replace(/^www\./, ''));
  const on = sites.slice(0, 3);
  const where = on.length > 1 ? `${on.slice(0, -1).join(', ')} or ${on[on.length - 1]}` : on[0];
  return `for “${humanQuery(q)}”${where ? ` on ${where}` : ''}`;
};
/** A title Google cut short ("Scan ...") ends in one ellipsis, so a period is never added after it. */
const cutTitle = (t, n) => clip(String(t ?? '').replace(/\s*(?:…|\.{3,})\s*$/, '…'), n);
// A result title. Google sometimes uses the bare link as the title (10 Dec 2026:
// "https://www.dms.myflorida.com/media/state_purchasi..."): name the site instead.
const titleText = (t, n = 140) => {
  const s = String(t ?? '').trim();
  if (/^(?:https?:\/\/|www\.)\S+$/i.test(s)) {
    const site = (s.match(/^(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)/i) || [])[1];
    return site ? `A page on ${site.toLowerCase()}` : 'A web page';
  }
  return cutTitle(s, n);
};
/** '"jane doe" (arrested OR mugshot OR DUI)' -> 'jane doe arrested'. Site filters are dropped. */
export function humanQuery(q) {
  return String(q ?? '')
    .replace(/\((?:\s*(?:OR\s+)?site:\S+?)+\s*\)/gi, ' ')
    .replace(/site:\S+/gi, ' ')
    .replace(/\(([^()]*)\)/g, (m, inner) => inner.split(/\s+OR\s+/i)[0])
    .replace(/["“”]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
const CONCERNS = { bad_reviews: 'Bad reviews', arrest_court: 'Arrests or court records', old_news: 'Old news articles', explicit_content: 'Explicit or private content', negative_articles: 'Negative articles' };
const concernLabel = (c) => { const t = String(c ?? '').trim(); return CONCERNS[t] ?? (/^[a-z]+(?:_[a-z]+)+$/.test(t) ? t.replace(/_/g, ' ') : t); };
const SEARCH_FAMILY = {
  name: 'Your name', name_quoted: 'Your exact name', name_city: 'Your name with your city', name_state: 'Your name with your state', name_page2: 'Page two of your name',
  business: 'Your name with your workplace', handle: 'Your name with your handle', founder: 'Founder and owner searches', site_employee: 'Employee review sites',
  scam: 'Scam searches', sweep_scam: 'Scam searches', sweep_scam_quoted: 'Scam searches', reviews: 'Reviews and complaints', sweep_complaints: 'Reviews and complaints', sweep_complaints_quoted: 'Reviews and complaints',
  reddit: 'Reddit', court: 'Court and lawsuit searches', site_court: 'Court record sites', sweep_arrest: 'Arrest searches', sweep_arrest_quoted: 'Arrest searches',
  sweep_exposed: 'Controversy searches', sweep_exposed_quoted: 'Controversy searches', news_web: 'News', google_news: 'Google News', site_complaints: 'Complaint sites', site_directories: 'Directories and profiles',
};
const NOT_CHECKED_REASON = { provider_status: 'the search service did not answer', transport: 'the search service did not answer', deadline: 'out of time', already_spent: 'skipped', missing_credentials: 'not run' };
/** "sweep_arrest: provider_status" -> "Arrest searches: the search service did not answer". */
function notCheckedLabel(item) {
  // AI answers the scanner could not get or review (10 Dec 2026: the raw
  // "ai: ChatGPT did not answer" reached the reader).
  const ai = String(item).match(/^ai: (.+?) (did not answer|not assessed)$/);
  if (ai) return `${ai[1]}: ${ai[2] === 'did not answer' ? 'it did not answer during this check' : 'its answer could not be reviewed'}`;
  const m = String(item).match(/^([a-z0-9_]+): ([a-z_]+)$/);
  if (!m) return humanQuery(item);
  return `${SEARCH_FAMILY[m[1]] ?? m[1].replace(/_/g, ' ')}: ${NOT_CHECKED_REASON[m[2]] ?? m[2].replace(/_/g, ' ')}`;
}
const normKey = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const uniqueBy = (items, key) => { const seen = new Set(); return items.filter((x) => { const k = key(x); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
const clip = (s, n) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).replace(/\s+\S*$/, '')}…` : t; };
/** A plan's scope can point at the tier below ("Plus, with a tighter review cadence"): spell it out. */
function includesOf(plan, plans, depth = 0) {
  const scope = String(plan?.scope ?? '').trim();
  const m = scope.match(/^([A-Z][A-Za-z]+),\s*(?:plus\s+|with\s+)?(.+)$/);
  const base = m && depth < 4 ? plans.find((p) => p !== plan && p.service === plan.service && p.name.split(' ').pop() === m[1]) : null;
  const tidy = (t) => t.charAt(0).toUpperCase() + t.slice(1).replace(/\.$/, '');
  if (base) return [...includesOf(base, plans, depth + 1), tidy(m[2].replace(/^with\s+/, ''))];
  if (scope.includes(';')) return scope.split(/;\s*/).map((t) => tidy(t.trim())).filter(Boolean);
  return scope.includes('.') ? [tidy(scope)] : scope.split(/,\s*(?![^()]*\))/).map((t) => tidy(t.trim())).filter(Boolean);
}

// ---------- Validation ----------
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const schemaCheck = ajv.compile(SCHEMA);

/**
 * Published plans, from the site's /plans.json (built from src/data/pricing.ts),
 * so the report shows the same prices, terms and checkout links as /pricing.
 * Order: opts.plans (array) → a local file (opts.plansFile, or dist/plans.json
 * after `npm run build`) → https://www.protectmybrand.com/plans.json.
 */
export async function loadPlans(opts = {}) {
  if (Array.isArray(opts.plans)) return opts.plans;
  const file = opts.plansFile ?? join(ROOT, 'dist/plans.json');
  try { return JSON.parse(readFileSync(file, 'utf8')).plans; } catch {}
  if (opts.fetchPlans === false) return null;
  const cfg = { ...CONFIG, ...(opts.config ?? {}) };
  try {
    const res = await fetch(`${cfg.site}/plans.json`);
    if (res.ok) return (await res.json()).plans;
  } catch {}
  return null;
}

const withRef = (url, cfg, reportId) => {
  if (!cfg.checkout_ref_param) return url;
  const u = new URL(url);
  u.searchParams.set(cfg.checkout_ref_param, reportId);
  return u.toString();
};

/**
 * Validate a report. Returns { errors, warnings }. Errors block rendering:
 * schema problems, dangling references, findings without a linked source,
 * and banned language. Warnings are for people to review.
 */
export function validateReport(r, plans = null, config = {}) {
  const errors = [];
  const warnings = [];
  const cfg = { ...CONFIG, ...config };
  if (!schemaCheck(r)) {
    for (const e of schemaCheck.errors) errors.push(`schema ${e.instancePath || '/'} ${e.message}${e.params?.allowedValues ? ` (${e.params.allowedValues.join(', ')})` : ''}`);
    return { errors, warnings };
  }
  const byId = new Map();
  for (const res of r.results) {
    if (byId.has(res.id)) errors.push(`results: duplicate id "${res.id}"`);
    byId.set(res.id, res);
  }
  const need = (where, id) => { if (!byId.has(id)) errors.push(`${where}: unknown result id "${id}"`); return byId.get(id); };
  for (const id of r.snapshot.rows) {
    const res = need('snapshot.rows', id);
    if (res && res.query !== r.snapshot.query) warnings.push(`snapshot row "${id}" was captured under a different query ("${res.query}")`);
  }
  const findingIds = new Set();
  for (const f of r.findings) {
    if (findingIds.has(f.id)) errors.push(`findings: duplicate id "${f.id}"`);
    findingIds.add(f.id);
    for (const id of f.evidence) {
      const res = need(`finding ${f.id}`, id);
      if (res && !res.url && res.result_type !== 'ai_overview') errors.push(`finding ${f.id}: evidence "${id}" has no URL (every finding needs a clickable source)`);
      if (res && res.match === 'not_you') errors.push(`finding ${f.id}: evidence "${id}" is marked "not you"`);
    }
    if ((f.severity === 'high' || f.severity === 'medium') && !f.evidence.some((id) => byId.get(id)?.url)) errors.push(`finding ${f.id}: a ${f.severity} finding needs at least one linked source`);
  }
  for (const w of r.working ?? []) for (const id of w.result_ids ?? []) need('working', id);
  for (const group of ['not_you', 'unresolved']) for (const item of r.identity?.[group] ?? []) for (const id of item.result_ids ?? []) need(`identity.${group}`, id);
  for (const route of r.plan.routes) for (const id of route.finding_ids ?? []) if (!findingIds.has(id)) errors.push(`plan route ${route.route}: unknown finding id "${id}"`);
  for (const a of r.ai_answers ?? []) for (const id of a.finding_ids ?? []) if (!findingIds.has(id)) errors.push(`ai answer ${a.assistant}: unknown finding id "${id}"`);
  if (r.business_profile && r.subject.audit_type !== 'business') errors.push('business_profile is only for business audits');
  if (r.subject.audit_type === 'business' && r.recipient.first_name && r.recipient.first_name === r.subject.name.split(/\s+/)[0]) warnings.push('recipient.first_name looks like the first word of the business name; leave it empty unless it is a person');
  const negatives = r.results.filter((x) => x.match === 'confirmed' && x.classification === 'negative').length;
  if (!negatives && r.findings.some((f) => f.severity === 'high')) errors.push('a high finding exists but no confirmed negative result is counted');
  if (r.ai_answers?.length && !r.coverage.some((c) => c.category === 'ai' && c.status !== 'not_checked')) warnings.push('ai_answers present but coverage does not list the "ai" category as checked');
  // Without plan_name the plan rules choose at render time (applyRecommendation), then this runs on the result.
  if (r.engagement?.plan_name) {
    const e = r.engagement;
    const plan = plans?.find((p) => p.name === e.plan_name);
    if (!plans) errors.push('the plan list (/plans.json) is not available, so the recommended plan cannot be checked: run `npm run build` or pass plans');
    else if (!plan) errors.push(`engagement.plan_name "${e.plan_name}" is not a published plan (${plans.map((p) => p.name).join(', ')})`);
    else {
      if (plan.purchase === 'apply' && e.checkout_url) errors.push(`${plan.name} is by application: it cannot carry a checkout link`);
      if (plan.purchase === 'quote' && !e.checkout_url) warnings.push(`${plan.name} is priced per case and has no case checkout link: the report will offer a call instead`);
      if (plan.purchase === 'checkout' && !e.checkout_url && !plan.checkout_url) warnings.push(`${plan.name} has no published checkout link (checkout stays off on the site until payments go live, or none is set in src/data/pricing.ts): the report will offer a reply instead`);
    }
    if (plan && e.upgrade_checkout_url && !plan.upgrade_to) errors.push(`${plan.name} has no upgrade tier, so upgrade_checkout_url is not used`);
    if (plan && (e.protect_checkout_url || e.bundle_checkout_url) && !plan.offers_protect) errors.push(`${plan.name} does not offer the Protect add-on`);
    const upTier = plan?.upgrade_to && plans.find((p) => p.name === plan.upgrade_to);
    if (upTier && upTier.purchase === 'apply' && e.upgrade_checkout_url) errors.push(`${upTier.name} is by application: it cannot carry a checkout link`);
    const link = e.checkout_url || plan?.checkout_url;
    if (link && cfg.checkout_hosts?.length && !cfg.checkout_hosts.includes(new URL(link).hostname)) errors.push(`checkout link host "${new URL(link).hostname}" is not in config.checkout_hosts`);
  }
  const text = JSON.stringify([r.summary, r.findings.map((f) => [f.title, f.impact, f.recommended_action]), r.plan]).toLowerCase();
  for (const phrase of BANNED) {
    if (phrase === 'guarantee') {
      const hits = text.match(/[^.]{0,60}guarantee[^.]{0,30}/g) || [];
      for (const h of hits) if (!/\b(not|never|no|cannot)\b[^.]*guarantee/.test(h)) errors.push(`banned language: "${h.trim()}"`);
    } else if (text.includes(phrase)) errors.push(`banned fear/urgency language: "${phrase}"`);
  }
  return { errors, warnings };
}

// ---------- View model ----------
// ---------- Search-results look (snapshot and AI answers) ----------
// The snapshot is drawn the way a results page shows it: site icon, site name, the
// address as a breadcrumb, the title, the date and the snippet, plus our label.
const SITE_TINTS = ['#1a73e8', '#188038', '#c5221f', '#e37400', '#8430ce', '#12858d', '#5f6368'];
const siteName = (res) => res.publisher || host(res.url ?? '') || 'Source';
const siteIcon = (name) => {
  const letter = (name.match(/[A-Za-z0-9]/) || ['•'])[0].toUpperCase();
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { icon_letter: letter, icon_tint: SITE_TINTS[h % SITE_TINTS.length] };
};
const breadcrumb = (url) => {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean).map((x) => decodeURIComponent(x).replace(/[-_]+/g, ' ')).slice(0, 2);
    const crumb = [`${u.protocol}//${u.hostname}`, ...parts.map((x) => (x.length > 24 ? `${x.slice(0, 22)}…` : x))].join(' › ');
    return crumb;
  } catch { return url ?? ''; }
};
// Google often starts a snippet with the date ("Mar 31, 2021 — ..."); the result
// already shows the date, so the snippet drops it.
const LEAD_DATE = /^(?:[A-Z][a-z]{2,8}\.? \d{1,2}, \d{4}|\d{1,2} [A-Z][a-z]{2,8}\.? \d{4}|\d+ (?:minutes?|hours?|days?|weeks?|months?|years?) ago)\s*[—–-]\s*/;
const snippetText = (snippet, hasDate) => (hasDate ? String(snippet ?? '').replace(LEAD_DATE, '') : String(snippet ?? ''));
const shortDate = (iso) => (iso ? new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso)) : '');
const stars = (v) => Array.from({ length: 5 }, (_, i) => ({ fill: v >= i + 0.75 ? 'full' : v >= i + 0.25 ? 'half' : 'empty' }));
const sourceChip = (url) => ({ url, label: host(url), ...siteIcon(host(url)) });
// Google's own search, Shopping and redirect links are not sources (9 Dec 2026).
const GOOGLE_LINK = /^https?:\/\/(?:www\.)?google\.[a-z.]+\/(?:search|shopping|url|goto|aclk)(?:[/?]|$)/i;
const realSources = (urls) => (urls ?? []).filter((u) => typeof u === 'string' && !GOOGLE_LINK.test(u));
const assistantKind = (name = '') => (/google|gemini/i.test(name) ? 'google' : /chatgpt|openai/i.test(name) ? 'chatgpt' : /perplexity/i.test(name) ? 'perplexity' : /copilot|bing/i.test(name) ? 'copilot' : 'other');

function tagFor(res, biz = false) {
  // Business audits: a page that only uses the words in the name is "Not about you".
  const notYou = res.not_you_reason === 'unrelated' ? 'Not about you' : biz ? 'Not yours' : 'Not you';
  if (res.match === 'not_you') return res.classification === 'negative'
    ? { tag_label: `${notYou} · negative`, tag_class: 'tag-lookalike' }
    : { tag_label: notYou, tag_class: 'tag-notyou' };
  if (res.match === 'unresolved') return { tag_label: 'Unresolved', tag_class: 'tag-unresolved' };
  if (res.owned) return { tag_label: 'Yours', tag_class: 'tag-yours' };
  return { tag_label: res.classification[0].toUpperCase() + res.classification.slice(1), tag_class: `tag-${res.classification}` };
}

function sourceRow(res) {
  return {
    title: res.title,
    url: res.url ?? '',
    url_display: res.url ? urlDisplay(res.url) : '',
    host: rowHost(res),
    publisher: res.publisher ?? '',
    query: humanQuery(res.query),
    position_label: res.result_type === 'ai_overview' ? 'AI answer' : res.position ? `#${res.position}` : 'Not measured',
    published_label: res.published_at ? dayLabel(res.published_at) : 'Not stated',
    captured_label: shortTime(res.captured_at),
    match_label: MATCH[res.match],
    snippet_only: !!res.snippet_only,
  };
}

/** Counts are computed from results, never supplied, so they always reconcile. */
export function computeCounts(results) {
  const confirmed = results.filter((x) => x.match === 'confirmed');
  return {
    results: results.length,
    unique_urls: new Set(results.map((x) => x.url).filter(Boolean)).size,
    confirmed: confirmed.length,
    positive: confirmed.filter((x) => x.classification === 'positive').length,
    neutral: confirmed.filter((x) => x.classification === 'neutral').length,
    negative: confirmed.filter((x) => x.classification === 'negative').length,
    unresolved: results.filter((x) => x.match === 'unresolved').length,
    not_you: results.filter((x) => x.match === 'not_you').length,
  };
}

/** Page-1 bottom line: what it means, what can be removed, and the next step. */
function bottomLineView(r, cfg, engagement, advisor) {
  const s = signals(r);
  const nm = r.subject.audit_type === 'business' ? 'your business name' : 'your name';
  const other = r.subject.audit_type === 'business' ? 'a different business with your name' : 'a different person with your name';
  const may = r.findings.filter((f) => f.removal === 'may_qualify' || f.removal === 'can_update').length;
  const not = r.findings.filter((f) => f.removal === 'not_removable').length;
  let tone; let headline; let text;
  if (s.negatives) {
    tone = s.high ? 'serious' : 'warn';
    headline = s.negPages === 1 ? `1 harmful result is on page one when people search ${nm}.` : `${s.negPages} harmful results are on page one when people search ${nm}.`;
    // Removal is counted per finding (an issue can cover several results, or a result
    // that isn't harmful, such as an incomplete AI answer), so say so: the counts then
    // add up to the number of issues, not to the harmful results in the headline.
    const issues = r.findings.length;
    const parts = [
      may ? `${may} may qualify for removal or correction` : '',
      not ? `${not} can't be removed, but can be pushed down below results you control` : '',
    ].filter(Boolean);
    const removal = !parts.length ? ''
      : issues === 1 ? `The issue in this report ${may ? 'may qualify for removal or correction' : "can't be removed, but can be pushed down below results you control"}.`
      : `Of the ${issues} issues in this report, ${parts.join('; ')}.`;
    text = [
      s.high ? `${s.high} of them ${s.high === 1 ? 'is' : 'are'} serious.` : '',
      removal,
      'Until something outranks them, this is what people read before they contact you.',
      s.lookalikes ? `Page one also shows bad press about ${other}, which people can mistake for you.` : '',
    ].filter(Boolean).join(' ');
  } else if (s.lookalikes) {
    // Someone else's bad press on their page one: true, specific, and not theirs.
    tone = 'warn';
    headline = s.lookalikes === 1
      ? `Nothing harmful about you, but bad press about ${other} shows up when people search ${nm}.`
      : `Nothing harmful about you, but ${s.lookalikes} negative pages about ${other} show up when people search ${nm}.`;
    text = `${s.lookalikes === 1 ? 'It isn’t' : 'They aren’t'} about you, and you can’t have ${s.lookalikes === 1 ? 'it' : 'them'} removed. But people who don’t know you can’t tell you apart. Pages and profiles that are clearly yours can rank above ${s.lookalikes === 1 ? 'it' : 'them'}, so people find you first.`;
  } else if (s.confirmed === 0 && r.results.length) {
    // Nothing found is theirs (8 Dec 2026): say so with the counts, not as a thin presence.
    tone = 'warn';
    const biz = r.subject.audit_type === 'business';
    const searches = r.search.searches_run || r.search.queries.length;
    const c = computeCounts(r.results);
    const exists = (r.presence ?? []).filter(notRanking).length;
    headline = `People who search ${displayName(r.subject.name)} don’t find you.`;
    text = [
      `None of the ${c.results} results across ${plural(searches, 'search', 'searches')} could be confirmed as ${biz ? 'your business' : 'you'}.`,
      c.not_you > c.results / 2
        ? (!biz ? 'Most are about other people with your name.'
          : r.results.filter((x) => x.not_you_reason === 'unrelated').length > c.not_you / 2 ? 'Google shows pages that only use the words in your name instead.'
          : 'Google shows other businesses and pages that use the same words instead.')
        : '',
      exists ? `Your ${exists === 1 ? 'site or profile exists' : 'site and profiles exist'}, but ${exists === 1 ? 'it doesn’t' : 'they don’t'} show up in these searches.` : '',
      'Nothing harmful about you was found.',
    ].filter(Boolean).join(' ');
  } else if (s.visibility < 70) {
    tone = 'warn';
    const biz = r.subject.audit_type === 'business';
    // Say what is actually thin (9 Dec 2026: "people find very little" read wrong
    // next to 6 confirmed results and press coverage).
    const byId = new Map(r.results.map((x) => [x.id, x]));
    const onPageOne = (r.snapshot?.rows ?? []).some((id) => byId.get(id)?.match === 'confirmed');
    const yours = `${plural(s.confirmed, 'result', 'results')} ${s.confirmed === 1 ? 'is' : 'are'} confirmed as ${biz ? 'your business' : 'you'}`;
    if (!onPageOne && r.snapshot?.query) {
      headline = biz ? 'Nothing harmful was found, but your business is not on page one when people search its name.' : 'Nothing harmful was found, but you are not on page one when people search your name.';
      text = `${yours}, but none of them shows up on page one for “${humanQuery(r.snapshot.query)}”. Visibility is ${s.visibility}/100.`;
    } else {
      headline = biz ? 'Nothing harmful was found, but your business is hard to find.' : 'Nothing harmful was found, but you are hard to find.';
      text = `Visibility is ${s.visibility}/100: ${yours}, but much of what people find is not yours, or is missing or out of date.`;
    }
  } else {
    tone = 'ok';
    headline = 'Nothing harmful was found, and your search results look strong.';
    text = 'No work is needed. Protect is optional, to catch a new issue the day it appears.';
  }
  // The single worst thing on page one, quoted, with where it ranks.
  let worst = null;
  if (s.negatives) {
    const byId = new Map(r.results.map((x) => [x.id, x]));
    // Most serious first; among equals, what people see on a plain name search
    // (no "scam" or "lawsuit" added), then the highest position.
    const seenRank = (x) => [queryWeight(x.query) === 1 ? 0 : 1, x.result_type === 'ai_overview' ? 0 : x.position ?? 99];
    const candidates = [];
    for (const f of r.findings) {
      for (const id of f.evidence) {
        const x = byId.get(id);
        if (x && x.match === 'confirmed' && (x.result_type === 'ai_overview' || x.position != null)) candidates.push({ f, x, rank: [SEVERITY_ORDER[f.severity], ...seenRank(x)] });
      }
    }
    candidates.sort((a, b) => a.rank[0] - b.rank[0] || a.rank[1] - b.rank[1] || a.rank[2] - b.rank[2]);
    for (const { f, x: row } of candidates.slice(0, 1)) {
      worst = {
        title: String(row.result_type === 'ai_overview' ? f.title : row.title).replace(/^["“”'\s]+|["“”'\s]+$/g, '').replace(/\s*\.\.\.$|…$/, '…'),
        where: row.result_type === 'ai_overview' ? `in Google’s AI answer for “${humanQuery(row.query)}”` : `#${row.position} when someone searches “${humanQuery(row.query)}”`,
        site: rowHost(row),
        url: row.url ?? '',
      };
      break;
    }
  }
  // Business Profile lookup (8 Dec 2026): missing or not claimed is said plainly.
  // With nothing harmful found, it is the headline; otherwise one more sentence.
  if (s.gbpMissing) {
    const unclaimed = s.gbpStatus === 'unclaimed_verified';
    const line = unclaimed
      ? 'Google shows your business listing as not claimed, so you don’t control what it says.'
      : 'No Google Business Profile came up for your business, so it doesn’t show on Google Maps or in Google’s local results.';
    if (s.negatives || s.lookalikes) {
      text = `${text} ${line}`;
    } else {
      tone = 'warn';
      const was = headline;
      headline = unclaimed ? 'Your Google business listing isn’t claimed.' : 'Your business doesn’t show up on Google Maps.';
      text = [line, s.confirmed === 0 && r.results.length ? was : '', text.replace(/No work is needed\. Protect is optional, to catch a new issue the day it appears\./, '').trim()].filter(Boolean).join(' ');
    }
  }
  const first = engagement.show ? engagement.first : null;
  return {
    show: true, tone, headline, text, worst, has_worst: !!worst,
    // No plan yet (rule R1): the next step is the call, so put it beside the bottom line.
    call_only: !first && advisor.has_booking ? { label: advisor.call_label, url: advisor.booking_url } : null,
    plan: first ? first.plan_name : '',
    cta_label: first ? first.cta_label : '',
    cta_url: first ? first.cta_url : '',
    call_label: advisor.has_booking ? advisor.call_label : '',
    call_url: advisor.booking_url,
  };
}

const NEXT_STEPS = [
  { title: 'Choose your plan', text: 'Start the plan below, or book a call with Branden if you have questions first.' },
  { title: 'We confirm it in writing', text: 'The searches we target, what can be removed and what can only be pushed down, before any work starts.' },
  { title: 'Work starts', text: 'Removal requests where results qualify; new pages, profiles and listings built to outrank the rest.' },
  { title: 'You see every move', text: 'A monthly report with links and positions. No long-term contract; cancel anytime.' },
];

// A one-time plan (Get Found on Google + AI): no monthly reports or cancelling.
const ONE_TIME_STEPS = (plan, advisor) => [
  { title: `Start ${plan.name}`, text: `One payment, no monthly fee.${advisor.has_booking ? ` Or ${advisor.call_label.charAt(0).toLowerCase()}${advisor.call_label.slice(1)} if you have questions first.` : ''}` },
  { title: 'We claim or set up your profile', text: 'Your Google Business Profile, with the right name, address, phone, hours and categories. Google decides how a business is verified; we take you through it.' },
  { title: 'Listed where people look', text: 'Bing Places and Apple Business Connect, with the same details, so maps and assistants agree.' },
  { title: 'Ready for AI search', text: 'Your website is set up so AI search tools can read it, and we claim your ChatGPT listing where ChatGPT already lists the business.' },
];
const ONE_TIME_FAQ = [
  { q: 'Is there a contract?', a: 'No. It is one payment, with no monthly fee and nothing to cancel.' },
  { q: 'How long does it take?', a: 'We start when you pay. Google decides how and when a profile is verified, so we won’t promise a date; we tell you where it stands at each step.' },
];

// No plan yet (rule R1: too little confirmed as theirs): the call comes first.
const CONFIRM_STEPS = (advisor) => [
  { title: advisor.has_booking ? advisor.call_label : 'Reply to this report', text: 'We go through this report with you and confirm which sites, profiles and results are yours.' },
  { title: 'We recommend a plan, or none', text: 'Once we know what is yours, we tell you what would help and what it costs. If nothing needs work, we say so.' },
  { title: 'You decide', text: 'Nothing starts until you choose. Plans are billed monthly, with no long-term contract.' },
];

// When nothing negative about them was found, the removal question doesn't apply.
const CLEAN_FAQ = (biz) => [
  { q: biz ? 'Why doesn’t my business show up?' : 'Why don’t I show up?', a: `Search engines rank the pages they can tie to a name. When few pages clearly about ${biz ? 'your business' : 'you'} exist, or other pages use the same words, those rank instead. Pages and profiles you control, using your exact name, are how you show up first.` },
  { q: 'Can you remove these results?', a: `Nothing negative about ${biz ? 'your business' : 'you'} was found, so there is nothing of yours to remove. The other results belong to someone else; what changes them is pages of yours that rank above them.` },
];

const REPORT_FAQ = [
  { q: 'Can you remove these results?', a: 'Some can be. Results that break a site’s own rules or the law may qualify for removal, and publishers can correct or update their pages; each finding above says which applies. Court records and official notices usually can’t be removed, but they can be pushed down below accurate results you control.' },
  { q: 'What happens if I do nothing?', a: 'Results like these usually stay where they are until something outranks them or the publisher changes them. The searches in this report show what people see today.' },
  { q: 'How long does it take?', a: 'Repair and presence work usually take months, and you see progress in every monthly report. We won’t promise a date, because search engines and publishers decide what moves.' },
  { q: 'Is there a contract?', a: 'No long-term contract. Plans are billed monthly, and you can cancel anytime. Larger cases are scoped in writing before any work starts.' },
];

/** PMB Reputation Score v1.0 (report-kit/SCORING.md), with its working shown. */
function scoreView(r, cfg) {
  if (cfg.scoring_enabled === false) return { show: false };
  const s = computeScore(r);
  const rep = s.reputation;
  const vis = s.visibility;
  const visParts = [
    `Your own pages hold ${vis.owned} of the ${vis.shown} top results for ${r.snapshot.query} (${vis.owned_pts} of 40 points).`,
    vis.presence_pts == null ? '' : `${vis.presence_found} of ${vis.presence_total} key sites, profiles and listings are in place (${vis.presence_pts} of 40).`,
    vis.gbp_pts == null
      ? (r.subject.audit_type === 'business' ? 'Business Profile status unknown, so it is left out.' : 'Business Profile does not apply to a personal audit, so it is left out.')
      : `Google Business Profile: ${vis.gbp_pts} of 20.`,
  ].filter(Boolean);
  const nm = r.subject.audit_type === 'business' ? 'your business' : 'your name';
  const BAND_COLOR = { Strong: '#3dd68c', Good: '#3dd68c', Mixed: '#f5b544', 'Needs attention': '#ff7a66', Serious: '#ff5a4f' };
  const REP_MEANING = {
    Serious: `Serious problems show up when people search ${nm}. Anyone who looks you up can read them before they ever talk to you.`,
    'Needs attention': `Serious problems show up when people search ${nm}. Anyone who looks you up can read them before they ever talk to you.`,
    Mixed: `Negative results sit right next to the good ones when people search ${nm}.`,
    Good: `Mostly positive, but a negative result still shows up when people search ${nm}.`,
    Strong: `What people find when they search ${nm} is mostly positive or neutral.`,
  };
  const visColor = vis.value >= 70 ? '#3dd68c' : vis.value >= 40 ? '#f5b544' : '#ff7a66';
  // The meaning follows what people actually find: with none of the top results theirs,
  // "some of what people find is yours" would be false whatever the points say (8 Dec 2026).
  const visMeaning = vis.owned === 0
    ? `None of the top results for ${r.subject.audit_type === 'business' ? 'your business name' : 'your name'} ${vis.presence_found ? 'are yours. Your site and profiles exist, but other pages rank above them' : 'are yours, so other sites decide what people read'}.`
    : vis.value >= 70 ? 'Most of what people find is yours.'
    : vis.value >= 40 ? 'Some of what people find is yours, but other sites still decide much of what they read.'
    : 'Little of what people find is yours, so other sites decide what they read about you.';
  const counts0 = computeCounts(r.results);
  const meter = (v) => Math.max(3, Math.min(100, Math.round(v)));
  return {
    show: true,
    rep_color: rep.scored ? BAND_COLOR[rep.band] ?? '#9fb0c6' : '#9fb0c6',
    rep_meter: rep.scored ? meter(rep.value) : 0,
    rep_meter_rest: rep.scored ? 100 - meter(rep.value) : 100,
    rep_meaning: rep.scored ? REP_MEANING[rep.band] ?? '' : `${counts0.confirmed === 0 ? 'We couldn’t link any of the' : `We could link only ${counts0.confirmed} of the`} ${counts0.results} results to ${r.subject.audit_type === 'business' ? 'your business' : 'you'} yet, too few to score. Confirm what is yours and we can score it. Being absent online is never scored as a risk.`,
    vis_color: visColor,
    vis_meter: meter(vis.value),
    vis_meter_rest: 100 - meter(vis.value),
    vis_meaning: visMeaning,
    version: s.version,
    approved_label: dateLabel(`${s.approved_on}T12:00:00Z`),
    rep_scored: rep.scored,
    rep_value: rep.value ?? '',
    rep_band: rep.band,
    rep_band_class: rep.scored ? rep.band.toLowerCase().replace(/\s+/g, '-') : 'not-scored',
    rep_confidence: rep.confidence,
    rep_explain: rep.scored
      ? `${rep.negative_share}% of what people see about you is negative, after weighting each of the ${rep.confirmed} results confirmed as yours by where it ranks, which search it came from, and how serious it is. ${rep.capped ? `That alone would give ${rep.formula}, but ${rep.cap_reason}, so the score is capped at ${rep.cap}.` : `Reputation score: 100 − ${rep.negative_share} = ${rep.value}.`} Confidence is ${rep.confidence.toLowerCase()}.`
      : `Fewer than 3 results could be confirmed as yours, so reputation is not scored. Being absent online is never scored as a risk.`,
    vis_value: vis.value,
    vis_band: vis.band,
    vis_explain: `${visParts.join(' ')} Visibility: ${vis.earned} of ${vis.possible} points, shown as ${vis.value}/100.`,
  };
}

const perLabel = (p) => (p.per === '/mo' ? '/mo' : ` ${p.per}`);
const priceLabel = (p) => `${p.price}${perLabel(p)}`;
// Recurring price as a number (any recurring cycle), so upgrade and bundle lines still compute.
const recurring = (p) => ((p.per === '/mo' || /^every \d+ days$/.test(p.per)) && /^\$[\d,]+$/.test(p.price) ? Number(p.price.replace(/[$,]/g, '')) : null);
const money = (n) => `$${n.toLocaleString('en-US')}`;

/** How to start one plan: checkout, apply, or talk to us. */
function ctaFor(plan, link, cfg, r, applyUrl, label) {
  if (plan.purchase !== 'apply' && link) return { kind: 'checkout', label: label ?? `Start ${plan.name}`, url: withRef(link, cfg, r.report_id), note: `Secure checkout. ${plan.cadence}. ${plan.cancellation}.` };
  if (plan.purchase === 'apply') return { kind: 'apply', label: `Apply for ${plan.name}`, url: applyUrl, note: 'By application: apply, consult call, then a written proposal before you pay.' };
  const talk = cfg.booking_url || `mailto:${cfg.email}?subject=${encodeURIComponent(`Start ${plan.name} (report ${r.report_id})`)}`;
  return { kind: 'talk', label: cfg.booking_url ? `Book a call to start ${plan.name}` : `Reply to start ${plan.name}`, url: talk, note: plan.purchase === 'quote' ? 'We confirm the figure for your case before you pay.' : 'We send your secure checkout link by email.' };
}

/**
 * The plan we recommend, plus the next tier up and Protect as protection moving
 * forward, each with its own way to start. Upgrade and add-on come from
 * /plans.json (upgrade_to, offers_protect), so they always match /pricing.
 */
function engagementView(r, plans, cfg, applyUrl, addOnName, rec) {
  const e = r.engagement;
  const plan = e && plans.find((p) => p.name === e.plan_name);
  if (!e || !plan) return { show: false };
  const main = ctaFor(plan, e.checkout_url || plan.checkout_url, cfg, r, applyUrl);
  const up = plan.upgrade_to && plans.find((p) => p.name === plan.upgrade_to);
  const addOn = plan.offers_protect && plans.find((p) => p.name === addOnName);
  const options = [{
    tag: rec?.optional ? 'Optional' : 'Recommended for you', featured: true, plan_name: plan.name, price_label: priceLabel(plan), setup: plan.setup,
    quote: e.quote ?? '', why: plan.scope, includes: includesOf(plan, plans), includes_text: includesOf(plan, plans).join('; '), note: e.note ?? '', terms: [plan.cadence, plan.minimum_term, plan.cancellation].join(' · '),
    reason: rec?.chosen_by === 'strategist' ? (e.override_reason ?? '') : (rec?.plan === plan.name ? rec.reason : ''),
    chosen_by: rec?.chosen_by === 'strategist' ? 'Chosen by your strategist' : `Chosen by PMB plan rules v${RULES_VERSION} from the findings above`,
    cta_label: main.label, cta_url: main.url, cta_note: main.note,
  }];
  if (up) {
    const cta = ctaFor(up, e.upgrade_checkout_url || up.checkout_url, cfg, r, applyUrl, up.purchase === 'apply' ? undefined : `Upgrade to ${up.name}`);
    const diff = recurring(up) != null && recurring(plan) != null && up.per === plan.per ? `+${money(recurring(up) - recurring(plan))}${perLabel(plan)} over ${plan.name}` : '';
    options.push({
      tag: 'Upgrade', featured: false, plan_name: up.name, price_label: priceLabel(up), setup: up.setup, quote: '',
      why: `${up.best_for ? `${up.best_for}. ` : ''}${String(up.scope).replace(/\.$/, '')}.`, note: diff, terms: [up.cadence, up.cancellation].join(' · '),
      cta_label: cta.label, cta_url: cta.url, cta_note: cta.note,
    });
  }
  if (addOn) {
    const bundle = e.bundle_checkout_url || plan.bundle_checkout_url;
    const cta = bundle
      ? { label: `Start ${plan.name} + ${addOn.name}`, url: withRef(bundle, cfg, r.report_id), note: 'One secure checkout for both.' }
      : ctaFor(addOn, e.protect_checkout_url || addOn.checkout_url, cfg, r, applyUrl, `Add ${addOn.name}`);
    const together = recurring(addOn) != null && recurring(plan) != null && addOn.per === plan.per ? `Together with ${plan.name}: ${money(recurring(addOn) + recurring(plan))}${perLabel(plan)}` : '';
    options.push({
      tag: 'Protection moving forward', featured: false, plan_name: `Add ${addOn.name}`, price_label: `+${priceLabel(addOn)}`, setup: addOn.setup, quote: '',
      why: `Keeps what we fix from coming back: ${addOn.scope.charAt(0).toLowerCase()}${addOn.scope.slice(1)}.`, note: together,
      terms: [addOn.cadence, addOn.cancellation].join(' · '), cta_label: cta.label, cta_url: cta.url, cta_note: cta.note,
    });
  }
  return { show: true, plan_name: plan.name, options, cols: `c${options.length}`, has_more: options.length > 1, first: options[0], more: options.slice(1) };
}

export function buildReportView(r, opts = {}) {
  const cfg = { ...CONFIG, ...(opts.config ?? {}) };
  const byId = new Map(r.results.map((x) => [x.id, x]));
  const c = computeCounts(r.results);
  const findings = [...r.findings].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  const numberOf = new Map(findings.map((f, i) => [f.id, i + 1]));
  const biz = r.subject.audit_type === 'business';
  const notYouLabel = biz ? 'Not yours' : 'Not you';
  const counts = [
    { label: 'Results', n: c.results, cls: '' },
    { label: 'Yours', n: c.confirmed, cls: '' },
    // Positive, neutral and negative count only results that are theirs; with none, the
    // three zeros say nothing (8 Dec 2026).
    ...(c.confirmed ? [
      { label: 'Positive', n: c.positive, cls: c.positive ? 'c-pos' : '' },
      { label: 'Neutral', n: c.neutral, cls: '' },
      { label: 'Negative', n: c.negative, cls: c.negative ? 'c-neg' : '' },
    ] : []),
    { label: 'Unresolved', n: c.unresolved, cls: '' },
    { label: notYouLabel, n: c.not_you, cls: '' },
  ];
  const findingView = findings.map((f) => {
    const sources = f.evidence.map((id) => sourceRow(byId.get(id)));
    return {
      ...f,
      n: numberOf.get(f.id),
      severity_label: SEVERITY[f.severity],
      route_label: ROUTE[f.route],
      allegation: !!f.allegation,
      has_shots: !!f.screenshots?.length,
      screenshots: (f.screenshots ?? []).map((s) => ({ ...s, alt: s.alt ?? s.caption })),
      impact: f.impact ?? '',
      context: f.context ?? '',
      has_removal: !!f.removal,
      removal_label: f.removal ? REMOVAL[f.removal][0] : '',
      removal_class: f.removal ? REMOVAL[f.removal][1] : '',
      removal_note: f.removal_note ?? '',
      sources,
      first_source: sources.find((s) => s.url) ?? {},
    };
  });
  const snapshotRows = r.snapshot.rows.map((id) => {
    const res = byId.get(id);
    const isAi = res.result_type === 'ai_overview';
    // An AI Overview row shows the captured answer for the same search, when there is one.
    const ai = isAi ? (r.ai_answers ?? []).find((a) => assistantKind(a.assistant) === 'google' && a.prompt === r.snapshot.query) : null;
    const name = siteName(res);
    return {
      pos_label: isAi ? 'AI' : res.position ? `#${res.position}` : '·',
      source: [res.publisher, rowHost(res)].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · '),
      title: res.title,
      url: isAi ? '' : res.url ?? '',
      is_ai: isAi,
      ai_text: cleanAiText(ai?.answer_excerpt),
      ai_sources: uniqueBy(realSources(ai?.citations).map(sourceChip), (c) => c.label).slice(0, 4),
      site_name: name,
      ...siteIcon(name),
      crumb: res.url && !isAi ? breadcrumb(res.url) : '',
      date_label: shortDate(res.published_at),
      snippet: snippetText(res.snippet, !!res.published_at),
      has_rating: !!res.rating,
      rating_value: res.rating ? res.rating.value.toFixed(1) : '',
      rating_count: res.rating?.count != null ? `${res.rating.count} reviews` : '',
      rating_stars: res.rating ? stars(res.rating.value) : [],

      lookalike: isLookalike(res, r.subject.name, r.subject.audit_type),
      flag: res.match === 'confirmed' && res.classification === 'negative',
      ...tagFor(res, biz),
      // An AI Overview carries our check of what it says, the same label as in the AI section.
      ...(ai ? { tag_label: ASSESSMENT[ai.assessment], tag_class: `as-${ai.assessment}` } : {}),
    };
  });
  const snapCaptured = r.snapshot.rows.map((id) => byId.get(id)?.captured_at).filter(Boolean).sort()[0];
  const snapNoneYours = r.snapshot.rows.length > 0 && r.snapshot.rows.every((id) => byId.get(id)?.match !== 'confirmed');
  const snapNote = [r.snapshot.note ?? '', snapNoneYours ? `None of these results ${biz ? 'is your business' : 'could be confirmed as you'}.` : ''].filter(Boolean).join(' ');
  const subjectName = displayName(r.subject.name);
  const shown = (x) => ({ ...x, raw_label: x.label, label: titleText(x.label) });
  const notYou = uniqueBy((r.identity?.not_you ?? []).filter((x) => !/^ai overview$/i.test(String(x.label).trim())).map(shown), (x) => normKey(x.label));
  const unresolved = uniqueBy((r.identity?.unresolved ?? []).filter((x) => !/^ai overview$/i.test(String(x.label).trim())).map(shown), (x) => normKey(x.label));
  const confirmedList = uniqueBy(r.results.filter((x) => x.match === 'confirmed' && x.result_type !== 'ai_overview' && x.url), (x) => x.url)
    .map((x) => ({ title: titleText(x.title, 110), url: x.url, where: [rowHost(x), x.position ? `#${x.position}` : '', searchFor(x.query)].filter(Boolean).join(' · ') }));
  const working = uniqueBy(r.working ?? [], (x) => normKey(x.title)).map((x) => {
    // Google cuts long titles with "..."; the list adds its own period (9 Dec 2026: "Scan ....").
    const title = cutTitle(x.title, 110);
    return { ...x, title, title_end: /[.!?…]$/.test(title) ? title : `${title}.`, text: clip(x.text, 200) };
  });
  // Unresolved results are already listed under Identity check; list only the rest here.
  const listedUnresolved = new Set(unresolved.slice(0, 8).map((x) => normKey(x.raw_label)));
  const notVerified = uniqueBy((r.not_verified ?? []).filter((t) => !/^ai overview$/i.test(String(t).trim()) && !listedUnresolved.has(normKey(t))).map((t) => titleText(t)), normKey);
  const notChecked = (r.not_checked ?? []).filter((t) => !/checked, no results$/i.test(t)).map(notCheckedLabel);
  const applyUrl = cfg.apply_url || cfg.booking_url || `mailto:${cfg.email}?subject=${encodeURIComponent('Repair Private application')}`;
  const view = {
    is_sample: /^SAMPLE-/.test(r.report_id),
    correction: r.correction?.note ? { show: true, note: r.correction.note } : { show: false },
    font_face_css: opts.fontFaceCss ?? '',
    logo_svg: opts.logoSvg ?? '',
    brand: { company: cfg.company, site_host: host(cfg.site), email: cfg.email, logo_png: cfg.logo_png, privacy_url: cfg.privacy_url },
    meta: {
      report_id: r.report_id,
      subject_name: subjectName,
      audit_type_label: r.subject.audit_type === 'business' ? 'Business audit' : 'Personal audit',
      date_label: dateLabel(r.search.completed_at),
      completed_label: dateTimeLabel(r.search.completed_at),
      searches_run: r.search.searches_run,
      engine: r.search.engine ?? 'Google',
      geo: displayPlace(r.search.geo),
      locale: r.search.locale ?? '',
      device_label: DEVICE[r.search.device] ?? '',
      queries_count: r.search.queries.length,
      results_count: c.results,
      unique_urls: c.unique_urls,
    },
    counts,
    // Email: Results, Yours, Negative over Positive, Neutral, Unresolved; with nothing
    // confirmed as theirs, one row of the four counts that mean something.
    counts_row1: c.confirmed ? [counts[0], counts[1], counts[4]] : counts,
    counts_row2: c.confirmed ? [counts[2], counts[3], counts[5]] : [],
    clean: c.negative === 0,
    summary: r.summary,
    concern: concernLabel(r.concern),
    has_top: findingView.some((f) => f.severity !== 'info'),
    top: findingView.filter((f) => f.severity !== 'info').slice(0, 3),
    top_cols: `c${Math.min(3, findingView.filter((f) => f.severity !== 'info').length)}`,
    snapshot: {
      query: r.snapshot.query, rows: snapshotRows, note: snapNote, captured_label: dateTimeLabel(snapCaptured),
      // Where the search was run, so the reader knows which results page this is.
      where_label: [r.search?.engine ?? 'Google', r.search?.device ? r.search.device[0].toUpperCase() + r.search.device.slice(1) : '', displayPlace(r.search?.geo)].filter(Boolean).join(' · '),
    },
    findings: findingView,
    findings_count: findingView.length ? `${plural(findingView.length, 'finding', 'findings')} detailed · every source linked` : '',
    has_working: !!working.length,
    working,
    working_count: working.length,
    working_label: plural(working.length, 'positive page', 'positive pages'),
    first_working: working[0] ?? null,
    identity: {
      confirmed: c.confirmed,
      intro: biz
        ? `${plural(c.confirmed, 'result', 'results')} confirmed as your business. Results that are not yours are listed here and never counted against you.`
        : `${plural(c.confirmed, 'result', 'results')} confirmed as yours. Same-name results are listed here and never counted against you.`,
      // What was confirmed is listed too, not only counted (9 Dec 2026).
      has_confirmed: !!confirmedList.length,
      confirmed_label: biz ? 'Your business' : 'Yours',
      confirmed_list: confirmedList.slice(0, 8),
      confirmed_more: confirmedList.length > 8 ? `and ${confirmedList.length - 8} more` : '',
      not_you_label: notYouLabel,
      not_you_legend: biz ? 'Another business, or a page that only shares the words in your name; never counted against you' : 'Someone with the same name; never counted against you',
      lookalikes: r.results.filter((x) => isLookalike(x, r.subject.name, r.subject.audit_type))
        .filter((x, i, all) => all.findIndex((y) => (y.url ?? y.id) === (x.url ?? x.id)) === i)
        .map((x) => ({ title: titleText(x.title), url: x.url ?? '', url_display: x.url ? urlDisplay(x.url) : '', where: [rowHost(x), x.position ? `#${x.position}` : '', searchFor(x.query)].filter(Boolean).join(' · ') })),
      has_not_you: !!notYou.length,
      not_you: notYou.slice(0, 8),
      not_you_more: notYou.length > 8 ? `and ${notYou.length - 8} more` : '',
      has_unresolved: !!unresolved.length,
      unresolved: unresolved.slice(0, 8),
      unresolved_more: unresolved.length > 8 ? `and ${unresolved.length - 8} more, listed under Coverage and limits` : '',
    },
    // Star ratings people see next to results that are theirs (review sites, listings).
    ratings: uniqueBy(r.results.filter((x) => x.rating && x.match === 'confirmed' && x.url), (x) => host(x.url))
      .map((x) => ({ site: siteName(x), url: x.url, url_display: urlDisplay(x.url), value: x.rating.value.toFixed(1), count: x.rating.count != null ? String(x.rating.count) : 'Not shown' })),
    has_presence: !!r.presence?.length,
    presence: (r.presence ?? []).map((p) => ({
      ...p,
      status: notRanking(p) ? 'incomplete' : p.status,
      status_label: notRanking(p) ? 'Exists, not in search' : PRESENCE[p.status],
      url_display: p.url ? urlDisplay(p.url) : '', note: p.note ?? '',
    })),
    business_profile: r.business_profile
      ? {
          show: true,
          status_label: PROFILE[r.business_profile.status],
          status_class: PROFILE_CLASS[r.business_profile.status],
          eligibility_label: ELIGIBILITY[r.business_profile.eligibility] ?? '',
          rating: r.business_profile.rating ?? '',
          review_count: r.business_profile.review_count ?? 0,
          note: r.business_profile.note ?? '',
          url: r.business_profile.url ?? '',
          url_display: r.business_profile.url ? urlDisplay(r.business_profile.url) : '',
        }
      : { show: false },
    ai: {
      show: !!r.ai_answers?.length,
      items: (r.ai_answers ?? []).map((a) => ({
        ...a,
        answer_excerpt: cleanAiText(a.answer_excerpt),
        model: a.model ?? '',
        note: a.note ?? '',
        kind: assistantKind(a.assistant),
        kind_google: assistantKind(a.assistant) === 'google',
        captured_label: dateTimeLabel(a.captured_at),
        assessment_label: ASSESSMENT[a.assessment],
        has_citations: !!realSources(a.citations).length,
        citations: uniqueBy(realSources(a.citations).map((u) => ({ url: u, url_display: urlDisplay(u), ...sourceChip(u) })), (c) => c.label).slice(0, 8),
      })),
    },
    // What each category held: results seen, how many are theirs, how many are negative
    // about them. "None found in checked scope" alone read as "you have no website".
    coverage: r.coverage.map((x) => {
      const inCat = r.results.filter((y) => y.category === x.category);
      const checked = x.status === 'found' || x.status === 'none_found';
      const ai = x.category === 'ai';
      return {
        ...x, category_label: CATEGORY[x.category], note: x.note ?? '',
        status_label: checked ? 'Checked' : COVERAGE[x.status],
        status_class: checked ? 'found' : x.status,
        seen: !checked ? '' : ai ? plural((r.ai_answers ?? []).length, 'answer', 'answers') : String(inCat.length),
        yours: !checked || ai ? '' : String(inCat.filter((y) => y.match === 'confirmed').length),
        negative: !checked || ai ? '' : String(inCat.filter((y) => y.match === 'confirmed' && y.classification === 'negative').length),
        negative_class: inCat.some((y) => y.match === 'confirmed' && y.classification === 'negative') ? 'c-neg' : '',
      };
    }),
    // Every search we ran, with the best place anything of theirs held.
    searches: r.search.queries.map((q) => {
      const rows = r.results.filter((y) => y.query === q && y.result_type !== 'ai_overview');
      const mine = rows.filter((y) => y.match === 'confirmed' && y.position != null).sort((a, b) => a.position - b.position)[0];
      // The search exactly as run (with quotes, OR groups and site: limits), so it can be repeated.
      // A name in quotes alone is the exact-phrase search: say so, or it reads as the name search twice (9 Dec 2026).
      const label = /^["“][^"“”]+["”]$/.test(String(q).trim()) ? `${clip(q, 100)} (exact phrase)` : clip(q, 120);
      return { query: label, results: String(rows.length), yours: mine ? `#${mine.position}` : rows.length ? 'Not found' : 'No results' };
    }),
    has_not_checked: !!notChecked.length,
    not_checked_text: listText(notChecked),
    has_not_verified: !!notVerified.length,
    not_verified_text: listText(notVerified.slice(0, 12).map((t) => clip(t, 90))) + (notVerified.length > 12 ? `; and ${notVerified.length - 12} more` : ''),
    plan: {
      routes: r.plan.routes.map((x) => ({
        route_label: ROUTE[x.route],
        reason: x.reason,
        refs: (x.finding_ids ?? []).length ? `finding${x.finding_ids.length > 1 ? 's' : ''} ${x.finding_ids.map((id) => numberOf.get(id)).sort((a, b) => a - b).join(', ')}` : '',
      })),
      has_steps: !!r.plan.steps?.length,
      steps: r.plan.steps ?? [],
    },
    engagement: engagementView(r, opts.plans ?? [], cfg, applyUrl, opts.addOn ?? 'Protect Managed', opts.recommendation),
    clarify: opts.recommendation?.rule === 'R1' && !r.engagement ? { show: true, reason: opts.recommendation.reason } : { show: false },
    advisor: {
      name: cfg.advisor_name ?? '',
      first: (cfg.advisor_name ?? '').split(/\s+/)[0] ?? '',
      title: cfg.advisor_title ?? '',
      title_lower: (cfg.advisor_title ?? '').toLowerCase(),
      booking_url: cfg.booking_url ?? '',
      has_booking: !!cfg.booking_url,
      call_label: cfg.booking_url ? `Book a call with ${(cfg.advisor_name ?? 'us').split(/\s+/)[0]}` : '',
    },
    score: scoreView(r, cfg),
    private_candidate: !!r.plan.private_candidate && !['Repair Private'].includes(r.engagement?.plan_name) && !(opts.plans ?? []).some((p) => p.name === r.engagement?.plan_name && p.upgrade_to === 'Repair Private'),
    owner_business_candidate: !!r.plan.owner_business_candidate && r.engagement?.plan_name !== 'Owner + Business',
    booking_url: cfg.booking_url ?? '',
    apply_url: applyUrl,
    pricing_url: cfg.pricing_url,
    // Email-only fields
    greeting: r.subject.audit_type === 'personal' && r.recipient.first_name ? `Hi ${displayName(r.recipient.first_name)},` : 'Hello,',
    preheader: '',
    report_url: opts.reportUrl ?? '',
    report_expires: opts.reportExpires ?? '',
    requested_label: r.search.started_at ? dateLabel(r.search.started_at) : '',
    address: cfg.physical_address || '[Company mailing address required]',
    address_class: cfg.physical_address ? '' : 'missing',
    next_steps: [],
    why_us: [
      { title: 'Evidence first', text: 'Every finding in this report links to its source, with the date and time we saw it.' },
      { title: 'Straight answers on removal', text: 'We tell you what can be removed and what can only be pushed down, before you pay.' },
      { title: 'No long-term contract', text: 'Plans are billed monthly. Cancel by email anytime: no notice period, no final invoice.' },
      { title: 'Proof of every move', text: 'Each month you see what changed, with links and positions.' },
      ...(cfg.google_rating?.count ? [{ title: `Rated ${cfg.google_rating.rating} on Google by our clients`, text: `${String(cfg.company ?? 'Protect My Brand').replace(/\s+LLC$/i, '')} has ${cfg.google_rating.count} client reviews on Google (as of ${cfg.google_rating.as_of}).`, url: cfg.google_rating.url ?? '' }] : []),
    ],
    faq: REPORT_FAQ,
  };
  const chosen = view.engagement.show ? (opts.plans ?? []).find((p) => p.name === view.engagement.plan_name) : null;
  const oneTime = chosen?.per === 'one-time';
  view.next_steps = (view.clarify.show || !view.engagement.show ? CONFIRM_STEPS(view.advisor) : oneTime ? ONE_TIME_STEPS(chosen, view.advisor) : NEXT_STEPS).map((x, i) => ({ ...x, n: i + 1 }));
  view.next_steps_label = view.clarify.show || !view.engagement.show ? 'What to do now' : oneTime ? `What happens after you start ${chosen.name}` : 'From choosing a plan to your first monthly report';
  if (!findingView.length && !view.identity.lookalikes.length) view.faq = [...CLEAN_FAQ(biz), ...REPORT_FAQ.slice(1).filter((x) => !/remove/i.test(x.q))];
  if (oneTime) {
    view.faq = [...view.faq.filter((x) => !/contract|how long/i.test(x.q)), ...ONE_TIME_FAQ];
    view.why_us = view.why_us.map((x) => x.title === 'No long-term contract' ? { title: 'One payment', text: 'No monthly fee and nothing to cancel.' }
      : x.title === 'Proof of every move' ? { title: 'You see every listing', text: 'Links to each profile and listing we set up, so you can check them yourself.' } : x);
  }
  view.brand_name = String(cfg.company ?? 'Protect My Brand').replace(/\s+LLC$/i, '');
  view.rating_url = cfg.google_rating?.url ?? '';
  // Our own rating, named as ours: next to a business's report it read as theirs (9 Dec 2026).
  view.trust = cfg.google_rating?.count ? { show: true, label: `${view.brand_name} is rated ${cfg.google_rating.rating} on Google · ${cfg.google_rating.count} client reviews`, url: cfg.google_rating.url ?? '' } : { show: false };
  view.bottom = bottomLineView(r, cfg, view.engagement, view.advisor);
  view.preheader = `${view.bottom.headline} Your private report is ready.`;
  return view;
}

// ---------- Rendering ----------
const fontFaceCss = () => {
  const font = readFileSync(join(ROOT, 'public/fonts/inter-latin-var.woff2')).toString('base64');
  return `@font-face{font-family:'Inter PMB';font-style:normal;font-weight:100 900;src:url(data:font/woff2;base64,${font}) format('woff2');}`;
};
const logoSvg = () => readFileSync(join(ROOT, 'public/brand/pmb-logo-horizontal.svg'), 'utf8').replace(/<\?xml[^>]*>/, '');
const emailHtml = (template, view) => juice(Mustache.render(read(`templates/${template}`), view), { removeStyleTags: false, preserveMediaQueries: true });
const text = (template, view) => Mustache.render(read(`templates/${template}`), view, {}, { escape: (s) => String(s) }).replace(/\n{3,}/g, '\n\n');

function addressCheck(cfg, strict) {
  if (cfg.physical_address) return [];
  const msg = 'config.physical_address is empty: commercial email law (CAN-SPAM) needs a real mailing address in every email footer';
  if (strict) throw new Error(msg);
  return [msg];
}

/**
 * Plan selection (rules v1.3, recommend.mjs). Without engagement.plan_name the
 * rules pick the plan; with one, it is a strategist's choice and must carry an
 * override_reason when it differs from the rules. Returns the report with the
 * effective engagement, the rules' recommendation, and notes for people.
 */
export function applyRecommendation(r, plans, cfg = CONFIG) {
  if (!r?.results || !r?.snapshot || !r?.plan || !r?.findings) return { report: r, recommendation: null, notes: [] };
  const rec = recommendPlan(r);
  const notes = [];
  const e = r.engagement ?? {};
  if (e.plan_name) {
    if (rec.plan && e.plan_name !== rec.plan && !e.override_reason) notes.push(`a strategist chose ${e.plan_name}, but plan rules v${RULES_VERSION} (${rec.rule}) recommend ${rec.plan}: add engagement.override_reason`);
    return { report: r, recommendation: { ...rec, chosen_by: 'strategist' }, notes };
  }
  if (cfg.auto_recommend === false || !rec.plan) return { report: r, recommendation: { ...rec, chosen_by: 'rules' }, notes };
  const plan = plans.find((p) => p.name === rec.plan);
  const engagement = { ...e, plan_name: rec.plan };
  // Links given for an upgrade or the Protect add-on don't apply to a plan the rules
  // picked that has neither (Get Found on Google + AI is one payment).
  if (plan && !plan.upgrade_to) delete engagement.upgrade_checkout_url;
  if (plan && !plan.offers_protect) { delete engagement.protect_checkout_url; delete engagement.bundle_checkout_url; }
  return { report: { ...r, engagement }, recommendation: { ...rec, chosen_by: 'rules' }, notes };
}

/** Render everything for one report. Returns { files, warnings }. */
export async function renderReport(input, opts = {}) {
  const cfg0 = { ...CONFIG, ...(opts.config ?? {}) };
  const plans = await loadPlans(opts);
  const { report: r, recommendation, notes } = applyRecommendation(input, plans ?? [], cfg0);
  opts = { ...opts, plans: plans ?? [], recommendation };
  const { errors, warnings } = validateReport(r, plans, opts.config);
  warnings.push(...notes);
  if (errors.length) throw new Error(`Report ${r?.report_id ?? ''} is not valid:\n- ${errors.join('\n- ')}`);
  if (opts.strict && warnings.length) throw new Error(`Warnings in strict mode:\n- ${warnings.join('\n- ')}`);
  const cfg = { ...CONFIG, ...(opts.config ?? {}) };
  warnings.push(...addressCheck(cfg, opts.strict));
  const view = buildReportView(r, { ...opts, fontFaceCss: fontFaceCss(), logoSvg: logoSvg() });
  const files = {
    'report.html': withScreenLayout(Mustache.render(read('templates/report.html.mustache'), view)),
    'email-report.html': emailHtml('email-report.html.mustache', view),
    'email-report.txt': text('email-report.txt.mustache', view),
    'email-subject.txt': `${r.correction?.note ? 'Corrected: your' : 'Your'} private audit for ${displayName(r.subject.name)} is ready\n`,
  };
  if (opts.pdf) files['report.pdf'] = await htmlToPdf(files['report.html'], r.report_id);
  if (opts.view) files['view.json'] = `${JSON.stringify({ ...view, font_face_css: '', logo_svg: '' }, null, 2)}\n`;
  return { files, warnings, view };
}

/** Confirmation email: { recipient: { email, first_name? }, subject_name, audit_type, confirm_url, expires_at? } */
export function renderConfirm(d, opts = {}) {
  const cfg = { ...CONFIG, ...(opts.config ?? {}) };
  const errors = [];
  if (!d?.recipient?.email) errors.push('recipient.email is required');
  if (!d?.subject_name) errors.push('subject_name is required');
  if (!/^https:\/\//.test(d?.confirm_url ?? '')) errors.push('confirm_url must be an https URL');
  if (errors.length) throw new Error(`Confirmation email is not valid:\n- ${errors.join('\n- ')}`);
  const warnings = addressCheck(cfg, opts.strict);
  const view = {
    brand: { company: cfg.company, site_host: host(cfg.site), email: cfg.email, logo_png: cfg.logo_png, privacy_url: cfg.privacy_url },
    greeting: d.audit_type !== 'business' && d.recipient.first_name ? `Hi ${d.recipient.first_name},` : 'Hello,',
    subject_name: d.subject_name,
    confirm_url: d.confirm_url,
    expires_label: d.expires_at ? dateTimeLabel(d.expires_at) : '',
    preheader: 'One click to confirm, then we run your free audit.',
    address: cfg.physical_address || '[Company mailing address required]',
    address_class: cfg.physical_address ? '' : 'missing',
  };
  return {
    files: {
      'email-confirm.html': emailHtml('email-confirm.html.mustache', view),
      'email-confirm.txt': text('email-confirm.txt.mustache', view),
      'email-confirm-subject.txt': 'Confirm your email to start your free audit\n',
    },
    warnings,
  };
}

export async function htmlToPdf(html, reportId = '') {
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle' });
    const foot = `<div style="width:100%;padding:0 0.55in;font-family:Helvetica,Arial,sans-serif;font-size:7.5px;color:#5b6b80;display:flex;justify-content:space-between">
      <span>${CONFIG.company} · ${host(CONFIG.site)} · Private and confidential</span>
      <span>Report ${String(reportId).replace(/[<>&"]/g, '')} · <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
    return await page.pdf({ format: 'Letter', printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: foot, preferCSSPageSize: true });
  } finally {
    await browser.close();
  }
}

// ---------- CLI ----------
async function main(argv) {
  const [kind, file, ...rest] = argv;
  const flag = (name) => rest.includes(`--${name}`);
  const value = (name) => { const i = rest.indexOf(`--${name}`); return i >= 0 ? rest[i + 1] : undefined; };
  if (!['report', 'confirm'].includes(kind) || !file) {
    console.error('Usage: node report-kit/render.mjs report|confirm <file.json> [--out dir] [--pdf] [--strict] [--report-url URL --report-expires TEXT]');
    process.exit(2);
  }
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const out = resolve(value('out') ?? join(HERE, 'out', String(data.report_id ?? 'confirm')));
  const result = kind === 'report'
    ? await renderReport(data, { pdf: flag('pdf'), view: flag('view'), strict: flag('strict'), plansFile: value('plans'), reportUrl: value('report-url'), reportExpires: value('report-expires'), config: value('booking-url') ? { booking_url: value('booking-url') } : undefined })
    : renderConfirm(data, { strict: flag('strict') });
  mkdirSync(out, { recursive: true });
  for (const [name, body] of Object.entries(result.files)) writeFileSync(join(out, name), body);
  for (const w of result.warnings) console.warn(`warning: ${w}`);
  console.log(`Rendered ${Object.keys(result.files).join(', ')} → ${out}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
}
