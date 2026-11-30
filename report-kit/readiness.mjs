#!/usr/bin/env node
// Scanner readiness: does a report carry everything the new report shows?
//
// Schema validation (render.mjs --strict) answers "is this file valid". This answers
// "is anything missing that the report needs to look and read the way we sell it":
// AI answers, the text and sources of the AI Overview, descriptions and positions
// on page one, presence, the Business Profile, removal notes.
//
//   node report-kit/readiness.mjs audit.json     prints the checklist; exit 1 if a "must" fails
//
// /api/scan-complete runs the same check on every hand-off: the result comes back in
// the response (`readiness`), and the team gets an email when a "must" fails.

import { readFileSync } from 'node:fs';

const AI_TOOLS = /chatgpt|openai|perplexity|gemini|copilot|bing|claude|grok|meta ai/i;
const isGoogleAi = (a) => /google/i.test(a.assistant ?? '') && !/gemini/i.test(a.assistant ?? '');

export function checkReadiness(r) {
  const items = [];
  const add = (level, key, label, ok, detail = '') => items.push({ level, key, label, ok: !!ok, detail });
  const results = r.results ?? [];
  const byId = new Map(results.map((x) => [x.id, x]));
  const rows = (r.snapshot?.rows ?? []).map((id) => byId.get(id)).filter(Boolean);
  const pageRows = rows.filter((x) => x.result_type !== 'ai_overview');
  const answers = r.ai_answers ?? [];
  const business = r.subject?.audit_type === 'business';

  // --- AI answers ---------------------------------------------------------
  const aiCov = (r.coverage ?? []).find((c) => c.category === 'ai');
  add('must', 'ai.checked', 'AI answers were checked (coverage row "ai")',
    aiCov && !['not_checked', 'not_applicable'].includes(aiCov.status),
    aiCov ? `status is "${aiCov.status}"` : 'no "ai" row in coverage');

  const aioRow = rows.find((x) => x.result_type === 'ai_overview');
  const aioAnswer = answers.find((a) => isGoogleAi(a) && a.prompt === r.snapshot?.query);
  if (aioRow) {
    add('must', 'ai.overview_text', 'The AI Overview on page one has its text and sources',
      aioAnswer && aioAnswer.answer_excerpt && aioAnswer.citations?.length,
      !aioAnswer ? 'send an ai_answers entry with assistant "Google AI Overview" and prompt exactly equal to snapshot.query'
        : !aioAnswer.citations?.length ? 'its citations[] (the source links) are empty' : '');
  } else {
    add('should', 'ai.overview_captured', 'An AI Overview was captured from the results page',
      results.some((x) => x.result_type === 'ai_overview'),
      'none in results: keep the ai_overview item from the search results instead of filtering to organic only (skip if Google showed none)');
  }

  const tools = answers.filter((a) => AI_TOOLS.test(a.assistant ?? ''));
  add('must', 'ai.assistants', 'Answers from an AI assistant (ChatGPT, Perplexity, Gemini or Copilot)',
    tools.length > 0, tools.length ? '' : 'only Google answers were sent; ask at least ChatGPT, word for word');
  add('should', 'ai.chatgpt', 'ChatGPT was asked (the site names it)',
    answers.some((a) => /chatgpt|openai/i.test(a.assistant ?? '')), 'no ai_answers entry with assistant "ChatGPT"');

  const unassessed = answers.filter((a) => !a.assessment || a.assessment === 'not_assessed' || !String(a.note ?? '').trim());
  add('must', 'ai.assessed', 'Every AI answer has our check (assessment and a one-sentence note)',
    answers.length > 0 && unassessed.length === 0,
    answers.length === 0 ? 'no AI answers sent' : unassessed.map((a) => a.assistant).join(', '));
  const uncited = answers.filter((a) => !a.citations?.length);
  add('should', 'ai.citations', 'AI answers list the sources they cited',
    answers.length > 0 && uncited.length === 0,
    uncited.length ? `no citations: ${uncited.map((a) => a.assistant).join(', ')}` : '');

  // --- What people see (page one) ----------------------------------------
  const noSnip = pageRows.filter((x) => !String(x.snippet ?? '').trim());
  add('must', 'serp.snippets', 'Page-one results have their description text (snippet)',
    pageRows.length > 0 && noSnip.length === 0, noSnip.length ? `missing on ${noSnip.map((x) => x.id).join(', ')}` : '');
  const noPos = pageRows.filter((x) => typeof x.position !== 'number');
  add('must', 'serp.positions', 'Page-one results have their position',
    pageRows.length > 0 && noPos.length === 0, noPos.length ? `missing on ${noPos.map((x) => x.id).join(', ')}` : '');
  add('should', 'serp.size', 'The snapshot shows page one (5 or more results)', pageRows.length >= 5, `${pageRows.length} results in snapshot.rows`);
  const reviews = results.filter((x) => x.result_type === 'review' && x.match === 'confirmed');
  // Complaint posts have no stars, so only flag a scanner that never sends ratings.
  add('should', 'serp.ratings', 'Star ratings are sent when Google shows them (rating on review results)',
    reviews.length === 0 || reviews.some((x) => x.rating), `none of the ${reviews.length} review results has a rating`);
  const news = results.filter((x) => x.result_type === 'news');
  const undated = news.filter((x) => !x.published_at);
  add('should', 'serp.dates', 'News results have their publish date', undated.length === 0, undated.length ? `no date on ${undated.map((x) => x.id).join(', ')}` : '');
  const queries = r.search?.queries ?? [];
  const empty = queries.filter((q) => !results.some((x) => x.query === q));
  add('should', 'serp.every_query', 'Every search run has its results in results[]', empty.length === 0, empty.length ? `nothing for ${empty.map((q) => JSON.stringify(q)).join(', ')}` : '');
  const sameName = results.filter((x) => x.match === 'not_you' && (x.result_type === 'ai_overview' || (typeof x.position === 'number' && x.position <= 10)));
  const unread = sameName.filter((x) => !x.classification);
  add('should', 'serp.lookalikes', 'Same-name results on page one say how they read (classification), so bad press about a look-alike is shown',
    unread.length === 0, unread.length ? `no classification on ${unread.map((x) => x.id).join(', ')}` : '');
  const s = r.search ?? {};
  const ctx = ['geo', 'device', 'locale', 'started_at'].filter((k) => !s[k]);
  add('should', 'search.context', 'Search context: city, device, language and start time', ctx.length === 0, ctx.length ? `missing search.${ctx.join(', search.')}` : '');

  // --- The rest of the report --------------------------------------------
  add('must', 'subject.audit_type', 'Audit type is set (personal or business)', ['personal', 'business'].includes(r.subject?.audit_type), 'subject.audit_type');
  add('must', 'presence', 'Presence table (own site, profiles, listings): drives the Visibility score', (r.presence ?? []).length > 0, 'presence[] is empty');
  if (business) {
    add('must', 'business_profile', 'Google Business Profile looked up', !!r.business_profile?.status, 'business_profile.status is missing');
  }
  const noNote = (r.findings ?? []).filter((f) => !String(f.removal_note ?? '').trim());
  add('should', 'findings.removal_note', 'Each finding says why it can or can\'t be removed (removal_note)', noNote.length === 0, noNote.length ? `missing on ${noNote.map((f) => f.id).join(', ')}` : '');
  const positives = results.some((x) => x.match === 'confirmed' && x.classification === 'positive');
  add('should', 'working', 'What is working is listed', !positives || (r.working ?? []).length > 0, 'positive results exist but working[] is empty');

  const must = items.filter((i) => i.level === 'must');
  const should = items.filter((i) => i.level === 'should');
  return {
    ready: must.every((i) => i.ok),
    must: { passed: must.filter((i) => i.ok).length, total: must.length },
    should: { passed: should.filter((i) => i.ok).length, total: should.length },
    missing: items.filter((i) => !i.ok).map((i) => ({ level: i.level, key: i.key, label: i.label, detail: i.detail })),
    items,
  };
}

export function readinessText(r, check = checkReadiness(r)) {
  const lines = [`Scanner readiness: ${r.report_id ?? '(no report_id)'} · ${r.subject?.audit_type ?? '?'} audit`];
  for (const i of check.items) lines.push(`  ${i.ok ? '✓' : '✗'} ${i.level.padEnd(6)} ${i.label}${!i.ok && i.detail ? `\n             ${i.detail}` : ''}`);
  lines.push('', `Ready: ${check.ready ? 'yes' : 'NO'} (must ${check.must.passed}/${check.must.total}, should ${check.should.passed}/${check.should.total})`);
  return lines.join('\n');
}

// CLI
if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) { console.error('Usage: node report-kit/readiness.mjs audit.json'); process.exit(2); }
  const r = JSON.parse(readFileSync(file, 'utf8'));
  const check = checkReadiness(r);
  console.log(readinessText(r, check));
  process.exit(check.ready ? 0 : 1);
}
