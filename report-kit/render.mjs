#!/usr/bin/env node
// ProtectMyBrand report kit: validate an audit report, then render the PDF
// report, the report email (HTML + text) and the confirmation email.
//
//   node report-kit/render.mjs report  <report.json>  [--out dir] [--pdf] [--view] [--strict] [--report-url URL --report-expires TEXT]
//   node report-kit/render.mjs confirm <confirm.json> [--out dir] [--strict]
//
// Library use: import { validateReport, buildReportView, renderReport, renderConfirm } from './render.mjs'.
// Templates are logic-less Mustache, so a Python backend can render the same
// files with `chevron` from the view this module builds (see README).

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Mustache from 'mustache';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import juice from 'juice';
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
const PROFILE = {
  found: 'Listing found', missing: 'No listing found', unclaimed_verified: 'Unclaimed (verified)', incomplete: 'Incomplete listing',
  duplicate: 'Duplicate listings', unknown: 'Status unknown', not_eligible: 'Not eligible', not_checked: 'Not checked',
};
const PROFILE_CLASS = { found: 'found', missing: 'missing', unclaimed_verified: 'incomplete', incomplete: 'incomplete', duplicate: 'inconsistent', unknown: 'unknown', not_eligible: 'not_applicable', not_checked: 'not_checked' };
const ELIGIBILITY = { eligible: 'Eligible for a Business Profile', not_eligible: 'Not eligible for a Business Profile', check_needed: 'Eligibility to confirm before setup' };
const ASSESSMENT = { accurate: 'Accurate', outdated: 'Outdated', inaccurate: 'Inaccurate', unsupported: 'Unsupported claim', mixed: 'Mixed', not_assessed: 'Not assessed' };
const MATCH = { confirmed: 'Yours', not_you: 'Not you', unresolved: 'Unresolved' };
const DEVICE = { desktop: 'Desktop', mobile: 'Mobile' };

// Fear, urgency and over-claim language the brief bans (§7), plus report-specific urgency.
const BANNED = ['act now', 'last chance', 'countdown', 'before it is too late', "before it's too late", 'could cost you', 'every new customer can read',
  'right now, google', 'we bury', 'bury it', 'we will get it taken down', 'we control google', 'guaranteed removal', 'guaranteed ranking', 'guarantee'];

// ---------- Helpers ----------
const fmt = (iso, opts) => (iso ? new Intl.DateTimeFormat('en-US', { timeZone: CONFIG.timezone, ...opts }).format(new Date(iso)) : '');
const dateLabel = (iso) => fmt(iso, { month: 'short', day: 'numeric', year: 'numeric' });
const dateTimeLabel = (iso) => fmt(iso, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
const shortTime = (iso) => fmt(iso, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
const dayLabel = (d) => (d ? new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${d}T12:00:00Z`)) : '');
const host = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
const urlDisplay = (url) => {
  try {
    const u = new URL(url);
    const s = (u.hostname.replace(/^www\./, '') + u.pathname).replace(/\/$/, '');
    return s.length > 52 ? `${s.slice(0, 50)}…` : s;
  } catch { return url; }
};
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const listText = (items) => items.join('; ');

// ---------- Validation ----------
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const schemaCheck = ajv.compile(SCHEMA);

/** Published plan names from src/data/pricing.ts (approved, not future). */
function publishedPlanNames() {
  try {
    const src = readFileSync(join(ROOT, 'src/data/pricing.ts'), 'utf8');
    return [...src.matchAll(/\{ service: '[a-z]+', name: '([^']+)'[^\n]*approved: true[^\n]*\}/g)]
      .filter((m) => !/future: true/.test(m[0])).map((m) => m[1]);
  } catch { return []; }
}

/**
 * Validate a report. Returns { errors, warnings }. Errors block rendering:
 * schema problems, dangling references, findings without a linked source,
 * and banned language. Warnings are for people to review.
 */
export function validateReport(r) {
  const errors = [];
  const warnings = [];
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
  if (r.business_profile && r.subject.audit_type !== 'business') errors.push('business_profile is only for business audits');
  if (r.subject.audit_type === 'business' && r.recipient.first_name && r.recipient.first_name === r.subject.name.split(/\s+/)[0]) warnings.push('recipient.first_name looks like the first word of the business name; leave it empty unless it is a person');
  const negatives = r.results.filter((x) => x.match === 'confirmed' && x.classification === 'negative').length;
  if (!negatives && r.findings.some((f) => f.severity === 'high')) errors.push('a high finding exists but no confirmed negative result is counted');
  if (r.ai_answers?.length && !r.coverage.some((c) => c.category === 'ai' && c.status !== 'not_checked')) warnings.push('ai_answers present but coverage does not list the "ai" category as checked');
  if (r.score && !r.score.methodology_approved) warnings.push('score present but methodology_approved is false: it will NOT be shown (Final Handoff §09)');
  if (r.engagement) {
    const names = publishedPlanNames();
    if (names.length && !names.includes(r.engagement.plan_name)) errors.push(`engagement.plan_name "${r.engagement.plan_name}" is not a published plan (${names.join(', ')})`);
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
function tagFor(res) {
  if (res.match === 'not_you') return { tag_label: 'Not you', tag_class: 'tag-notyou' };
  if (res.match === 'unresolved') return { tag_label: 'Unresolved', tag_class: 'tag-unresolved' };
  if (res.owned) return { tag_label: 'Yours', tag_class: 'tag-yours' };
  return { tag_label: res.classification[0].toUpperCase() + res.classification.slice(1), tag_class: `tag-${res.classification}` };
}

function sourceRow(res) {
  return {
    title: res.title,
    url: res.url ?? '',
    url_display: res.url ? urlDisplay(res.url) : '',
    host: res.url ? host(res.url) : '',
    publisher: res.publisher ?? '',
    query: res.query,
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

export function buildReportView(r, opts = {}) {
  const cfg = { ...CONFIG, ...(opts.config ?? {}) };
  const byId = new Map(r.results.map((x) => [x.id, x]));
  const c = computeCounts(r.results);
  const findings = [...r.findings].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);
  const numberOf = new Map(findings.map((f, i) => [f.id, i + 1]));
  const counts = [
    { label: 'Results counted', n: c.results, cls: '' },
    { label: 'Confirmed as yours', n: c.confirmed, cls: '' },
    { label: 'Positive', n: c.positive, cls: c.positive ? 'c-pos' : '' },
    { label: 'Neutral', n: c.neutral, cls: '' },
    { label: 'Negative', n: c.negative, cls: c.negative ? 'c-neg' : '' },
    { label: 'Unresolved', n: c.unresolved, cls: '' },
    { label: 'Not you (same name)', n: c.not_you, cls: '' },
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
      sources,
      first_source: sources.find((s) => s.url) ?? {},
    };
  });
  const snapshotRows = r.snapshot.rows.map((id) => {
    const res = byId.get(id);
    return {
      pos_label: res.result_type === 'ai_overview' ? 'AI' : res.position ? `#${res.position}` : '·',
      source: [res.publisher, res.url ? host(res.url) : ''].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · '),
      title: res.title,
      url: res.url ?? '',
      ...tagFor(res),
    };
  });
  const snapCaptured = r.snapshot.rows.map((id) => byId.get(id)?.captured_at).filter(Boolean).sort()[0];
  const subjectName = r.subject.name;
  const applyUrl = cfg.apply_url || cfg.booking_url || `mailto:${cfg.email}?subject=${encodeURIComponent('Repair Private application')}`;
  return {
    is_sample: /^SAMPLE-/.test(r.report_id),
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
      geo: r.search.geo ?? '',
      locale: r.search.locale ?? '',
      device_label: DEVICE[r.search.device] ?? '',
      queries_count: r.search.queries.length,
      unique_urls: c.unique_urls,
    },
    counts,
    counts_row1: [counts[0], counts[1], counts[4]],
    counts_row2: [counts[2], counts[3], counts[5]],
    clean: c.negative === 0,
    summary: r.summary,
    concern: r.concern ?? '',
    has_top: findingView.some((f) => f.severity !== 'info'),
    top: findingView.filter((f) => f.severity !== 'info').slice(0, 3),
    top_cols: `c${Math.min(3, findingView.filter((f) => f.severity !== 'info').length)}`,
    snapshot: { query: r.snapshot.query, rows: snapshotRows, note: r.snapshot.note ?? '', captured_label: dateTimeLabel(snapCaptured) },
    findings: findingView,
    findings_count: plural(findingView.length, 'finding', 'findings'),
    has_working: !!r.working?.length,
    working: r.working ?? [],
    first_working: r.working?.[0] ?? null,
    identity: {
      confirmed: c.confirmed,
      has_not_you: !!r.identity?.not_you?.length,
      not_you: r.identity?.not_you ?? [],
      has_unresolved: !!r.identity?.unresolved?.length,
      unresolved: r.identity?.unresolved ?? [],
    },
    has_presence: !!r.presence?.length,
    presence: (r.presence ?? []).map((p) => ({ ...p, status_label: PRESENCE[p.status], url_display: p.url ? urlDisplay(p.url) : '', note: p.note ?? '' })),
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
        model: a.model ?? '',
        note: a.note ?? '',
        captured_label: dateTimeLabel(a.captured_at),
        assessment_label: ASSESSMENT[a.assessment],
        has_citations: !!a.citations?.length,
        citations: (a.citations ?? []).map((u) => ({ url: u, url_display: urlDisplay(u) })),
      })),
    },
    coverage: r.coverage.map((x) => ({ ...x, category_label: CATEGORY[x.category], status_label: COVERAGE[x.status], note: x.note ?? '' })),
    has_not_checked: !!r.not_checked?.length,
    not_checked_text: listText(r.not_checked ?? []),
    has_not_verified: !!r.not_verified?.length,
    not_verified_text: listText(r.not_verified ?? []),
    plan: {
      routes: r.plan.routes.map((x) => ({
        route_label: ROUTE[x.route],
        reason: x.reason,
        refs: (x.finding_ids ?? []).length ? `finding${x.finding_ids.length > 1 ? 's' : ''} ${x.finding_ids.map((id) => numberOf.get(id)).sort((a, b) => a - b).join(', ')}` : '',
      })),
      has_steps: !!r.plan.steps?.length,
      steps: r.plan.steps ?? [],
    },
    engagement: r.engagement ? { show: true, ...r.engagement, note: r.engagement.note ?? '' } : { show: false },
    score: r.score?.methodology_approved ? { show: true, value: r.score.value, label: r.score.label } : { show: false },
    private_candidate: !!r.plan.private_candidate,
    owner_business_candidate: !!r.plan.owner_business_candidate,
    booking_url: cfg.booking_url ?? '',
    apply_url: applyUrl,
    pricing_url: cfg.pricing_url,
    // Email-only fields
    greeting: r.subject.audit_type === 'personal' && r.recipient.first_name ? `Hi ${r.recipient.first_name},` : 'Hello,',
    preheader: `${r.summary.headline} Your private report is ready.`,
    report_url: opts.reportUrl ?? '',
    report_expires: opts.reportExpires ?? '',
    requested_label: r.search.started_at ? dateLabel(r.search.started_at) : '',
    address: cfg.physical_address || '[Company mailing address required]',
    address_class: cfg.physical_address ? '' : 'missing',
  };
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

/** Render everything for one report. Returns { files, warnings }. */
export async function renderReport(r, opts = {}) {
  const { errors, warnings } = validateReport(r);
  if (errors.length) throw new Error(`Report ${r?.report_id ?? ''} is not valid:\n- ${errors.join('\n- ')}`);
  if (opts.strict && warnings.length) throw new Error(`Warnings in strict mode:\n- ${warnings.join('\n- ')}`);
  const cfg = { ...CONFIG, ...(opts.config ?? {}) };
  warnings.push(...addressCheck(cfg, opts.strict));
  const view = buildReportView(r, { ...opts, fontFaceCss: fontFaceCss(), logoSvg: logoSvg() });
  const files = {
    'report.html': Mustache.render(read('templates/report.html.mustache'), view),
    'email-report.html': emailHtml('email-report.html.mustache', view),
    'email-report.txt': text('email-report.txt.mustache', view),
    'email-subject.txt': `Your private audit for ${r.subject.name} is ready\n`,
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
    ? await renderReport(data, { pdf: flag('pdf'), view: flag('view'), strict: flag('strict'), reportUrl: value('report-url'), reportExpires: value('report-expires') })
    : renderConfirm(data, { strict: flag('strict') });
  mkdirSync(out, { recursive: true });
  for (const [name, body] of Object.entries(result.files)) writeFileSync(join(out, name), body);
  for (const w of result.warnings) console.warn(`warning: ${w}`);
  console.log(`Rendered ${Object.keys(result.files).join(', ')} → ${out}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((e) => { console.error(e.message); process.exit(1); });
}
