// Report kit checks: samples validate and render, counts and scores reconcile,
// plan offers and checkout links are right, and bad data is refused.
// Needs dist/plans.json: run `npm run build` first. Run: npm run test:report
import { readFileSync } from 'node:fs';
import { validateReport, renderReport, renderConfirm, computeCounts, loadPlans } from './render.mjs';
import { computeScore, isLookalike, legalMatters, queryWeight } from './score.mjs';
import { recommendPlan } from './recommend.mjs';
import { checkReadiness } from './readiness.mjs';
import { withScreenLayout, SCREEN_MARK } from './screen.mjs';

const load = (f) => JSON.parse(readFileSync(new URL(`./samples/${f}`, import.meta.url), 'utf8'));
const clone = (o) => JSON.parse(JSON.stringify(o));
let failed = 0;
const check = async (name, fn) => {
  try { await fn(); console.log(`  ok  ${name}`); } catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message.split('\n').join('\n      ')}`); }
};
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const expectError = (report, pattern) => {
  const { errors } = validateReport(report, plans);
  assert(errors.some((e) => pattern.test(e)), `expected an error matching ${pattern}, got: ${errors.join(' | ') || 'none'}`);
};

const plans = await loadPlans({ fetchPlans: false });
if (!plans) { console.error('dist/plans.json missing: run `npm run build` first'); process.exit(1); }
const personal = load('personal-repair.json');
const business = load('business-build.json');

await check('samples validate with no errors', () => {
  for (const r of [personal, business]) {
    const { errors } = validateReport(r, plans);
    assert(!errors.length, `${r.report_id}: ${errors.join('; ')}`);
  }
});

await check('counts are computed from results and reconcile', () => {
  const c = computeCounts(personal.results);
  assert(c.results === 14 && c.unique_urls === 12 && c.confirmed === 11, JSON.stringify(c));
  assert(c.positive + c.neutral + c.negative === c.confirmed, 'classified counts do not add up to confirmed');
  assert(c.unresolved === 1 && c.not_you === 2 && c.negative === 4, JSON.stringify(c));
});

await check('report renders every finding source and orders worst first', async () => {
  const { files } = await renderReport(personal);
  // Mustache escapes / and = as entities; browsers decode them, so compare decoded text.
  const html = files['report.html'].replace(/&#x2F;/g, '/').replace(/&#x3D;/g, '=').replace(/&amp;/g, '&');
  for (const f of personal.findings) for (const id of f.evidence) {
    const url = personal.results.find((x) => x.id === id).url;
    assert(html.includes(url), `missing source ${url}`);
  }
  const order = [...html.matchAll(/Finding (\d) · /g)].map((m) => m[1]).join('');
  assert(order === '123', `findings not numbered in order: ${order}`);
  assert(html.indexOf('A 2025 appeals opinion') < html.indexOf('A forum thread alleges'), 'high finding should come before medium');
});

await check('clean audit says so; business profile shows only for businesses', async () => {
  const clean = clone(business);
  for (const x of clean.results) if (x.classification === 'negative') x.classification = 'neutral';
  clean.findings = []; clean.plan.routes = [{ route: 'build', reason: 'Thin presence.' }];
  const { files } = await renderReport(clean);
  assert(files['report.html'].includes('No negative results identified within the searches performed.'), 'clean statement missing');
  assert(files['report.html'].includes('Google Business Profile'), 'business profile section missing');
  assert(files['email-report.txt'].includes('No negative results identified'), 'clean statement missing in text email');
});

await check('score v1.1: computed from evidence, capped by serious findings people see, kept apart, shown with its working', async () => {
  const p = computeScore(personal);
  // The 2025 appeals opinion (high) ranks #2 for the name: the formula gives 58, the cap 49.
  assert(p.reputation.value === 49 && p.reputation.band === 'Needs attention' && p.reputation.formula === 58 && p.reputation.capped && p.reputation.confidence === 'High', JSON.stringify(p.reputation));
  assert(p.visibility.value === 63 && p.visibility.possible === 80, JSON.stringify(p.visibility));
  const b = computeScore(business);
  assert(b.reputation.value === 49 && b.reputation.band === 'Needs attention', JSON.stringify(b.reputation));
  assert(b.visibility.value === 30 && b.visibility.band === 'Thin', JSON.stringify(b.visibility));
  const { files } = await renderReport(personal);
  assert(/49<\/b><span>\/100/.test(files['report.html']), 'reputation score not on page 1');
  assert(files['report.html'].includes('How your scores are calculated'), 'score working missing');
  assert(/Reputation score: 49\/100/.test(files['email-report.txt']), 'score missing from text email');
  // Absent online is never scored as a risk.
  const thin = clone(business);
  thin.results = thin.results.filter((x) => ['r1', 'r4', 'r6'].includes(x.id));
  thin.snapshot.rows = ['r1', 'r4']; thin.findings = []; thin.working = []; thin.identity = {};
  thin.plan.routes = [{ route: 'build', reason: 'Thin presence.' }]; delete thin.engagement;
  const t = computeScore(thin);
  assert(!t.reputation.scored && t.reputation.band === 'Not scored', 'thin presence was scored as a reputation risk');
  const tv = await renderReport(thin);
  assert(tv.files['report.html'].includes('Not scored yet'), 'not-scored label missing');
});

await check('score v1.1 page one: AI answers that repeat a finding count, site sweeps do not; look-alikes need the same name and are never from a sweep', async () => {
  // A high finding seen only in a checking search caps at 84 ...
  const base = clone(personal);
  const high = base.findings.find((f) => f.severity === 'high');
  for (const id of high.evidence) { const x = base.results.find((y) => y.id === id); x.query = `${base.subject.name} lawsuit`; }
  const checking = computeScore(base);
  assert(checking.reputation.value <= 84 && checking.reputation.value > 49, 'checking-search cap: ' + JSON.stringify(checking.reputation));
  // ... and at 49 once an AI assistant repeats it to people who ask.
  const told = clone(base);
  told.ai_answers = [...(told.ai_answers ?? []), { assistant: 'ChatGPT', prompt: 'Who is this?', captured_at: '2026-12-02T14:00:00Z', answer_excerpt: 'It is reported that ...', assessment: 'mixed', note: 'Repeats it.', finding_ids: [high.id] }];
  assert(computeScore(told).reputation.value === 49, 'an AI answer repeating a high finding counts as page one');
  assert(!validateReport(told).errors.length, 'finding_ids on an AI answer validate: ' + validateReport(told).errors.join('; '));
  const unknown = clone(told); unknown.ai_answers.at(-1).finding_ids = ['nope'];
  expectError(unknown, /ai answer ChatGPT: unknown finding id "nope"/);
  // A court-site sweep is a checking search, not page one for the name.
  const sweep = clone(base);
  for (const id of high.evidence) { const x = sweep.results.find((y) => y.id === id); x.query = `${sweep.subject.name} (site:casetext.com OR site:law.justia.com)`; x.position = 1; }
  assert(computeScore(sweep).reputation.value > 49, 'a site: sweep counted as page one');
  // Look-alikes: someone else with the same name, on a plain search, not a different name or a sweep.
  const name = personal.subject.name;
  const row = (title, query, position = 2) => ({ match: 'not_you', classification: 'negative', result_type: 'web', title, snippet: '', query, position });
  assert(isLookalike(row(`${name} sued in Ohio`, name), name), 'same name, plain search');
  assert(!isLookalike(row('Mayor Someone Else found guilty', name), name), 'a different name is not a look-alike');
  assert(!isLookalike(row(`${name} sued in Ohio`, `${name} (site:courtlistener.com)`), name), 'a sweep result is not a look-alike');
  assert(!isLookalike(row(`${name} sued in Ohio`, name, 14), name), 'page two is not a look-alike');
  assert(!isLookalike(row(`${name} sued in Ohio`, `${name} (scam OR fraud OR ripoff)`), name), 'an OR-group checking sweep is not a look-alike');
  assert(queryWeight(`${name} (Miami OR Florida)`) === 1, 'an OR group without checking words changed weight');
  // Business names (8 Dec 2026): the whole name, not a phrase that shares its first and last word.
  const biz = 'Protect My Brand';
  assert(!isLookalike(row('Take These 5 Steps to Protect Your Brand Under New Rules', biz, 2), biz, 'business'), '"Protect Your Brand" read as the business');
  assert(isLookalike(row('Protect My Brand LLC sued by customers', `${biz} lawsuit`, 2), biz, 'business'), 'the business name itself missed');
  assert(isLookalike({ ...row('Complaints about protectmybrand', biz, 3), url: 'https://example.com/protectmybrand' }, biz, 'business'), 'run-together name missed');
  assert(isLookalike(row('Protect Your Brand fraud case', biz, 2), biz), 'personal rule changed');
});

await check('score v1.2: every legal matter lowers the ceiling (one 69, two 49, three or more 29); grouped court records count each', async () => {
  const base = clone(personal);
  base.findings = base.findings.filter((f) => !/court|lawsuit|sued|v\./i.test(`${f.title} ${f.summary}`) && !f.evidence.some((id) => base.results.find((x) => x.id === id)?.category === 'legal'));
  const plain = computeScore(base);
  const legalRow = base.results.find((x) => x.match === 'confirmed' && x.url);
  const add = (r, n) => { for (let i = 0; i < n; i++) r.findings.push({ id: `legal${i}`, severity: 'medium', label: 'Reported', title: `Lawsuit number ${i + 1}`, summary: 'It is reported that a lawsuit was filed.', allegation: true, evidence: [legalRow.id], recommended_action: 'Read it.', route: 'repair' }); return r; };
  const one = computeScore(add(clone(base), 1)); const two = computeScore(add(clone(base), 2)); const three = computeScore(add(clone(base), 3));
  assert(legalMatters(add(clone(base), 3)) === 3, 'three legal findings count three');
  assert(one.reputation.value <= 69 && two.reputation.value <= 49 && three.reputation.value <= 29 && three.reputation.band === 'Serious', JSON.stringify([plain.reputation.value, one.reputation.value, two.reputation.value, three.reputation.value]));
  assert(/3 legal matters about you/.test(three.reputation.cap_reason), three.reputation.cap_reason);
  // Two court records grouped in one finding count as two matters.
  const grouped = clone(base);
  const courtA = { ...legalRow, id: 'rc1', url: 'https://law.example/a', title: 'Example v. Lender Bank', category: 'legal' };
  const courtB = { ...legalRow, id: 'rc2', url: 'https://law.example/b', title: 'Example v. Brand Co', category: 'legal' };
  grouped.results.push(courtA, courtB);
  grouped.findings.push({ id: 'g1', severity: 'high', label: 'Reported', title: 'Two business disputes', summary: 'Court records name you in two disputes.', allegation: true, evidence: ['rc1', 'rc2'], recommended_action: 'Read them.', route: 'repair' });
  assert(legalMatters(grouped) === 2 && computeScore(grouped).reputation.value <= 49, 'grouped court records: ' + legalMatters(grouped));
});

await check('plan offers: recommended + upgrade + protection, each with its own checkout', async () => {
  const { files } = await renderReport(business);
  const html = files['report.html'].replace(/&#x2F;/g, '/').replace(/&#x3D;/g, '=');
  for (const [label, url] of [['Start Repair Core', 'checkout.example.com/pmb/recommended'], ['Upgrade to Repair Plus', 'checkout.example.com/pmb/upgrade'], ['Add Protect Managed', 'checkout.example.com/pmb/protect-managed']]) {
    assert(html.includes(label), `missing offer button "${label}"`);
    assert(html.includes(url), `missing checkout link ${url}`);
  }
  assert(html.includes('+$1,250/mo over Repair Core'), 'upgrade difference missing');
  assert(html.includes('Together with Repair Core: $2,997/mo'), 'protection total missing');
  const mail = files['email-report.html'].replace(/&#x2F;/g, '/');
  assert(mail.includes('Start Repair Core') && mail.includes('Upgrade to Repair Plus') && mail.includes('Add Protect Managed'), 'email offers missing');
  assert(files['email-report.txt'].includes('Upgrade to Repair Plus: https://checkout.example.com/pmb/upgrade'), 'text email offers missing');
});

await check('plan offers: defaults, apply-only upgrade, reply fallback, reference parameter', async () => {
  let r = clone(business); r.engagement = { plan_name: 'Repair Intensive' };
  // A plan without a published checkout link (checkout can be live for the others).
  const noLink = plans.map((p) => (p.name === 'Repair Intensive' ? { ...p, checkout_url: null } : p));
  let html = (await renderReport(r, { plans: noLink, config: { booking_url: '', apply_url: '' } })).files['report.html'];
  assert(html.includes('Apply for Repair Private'), 'Intensive should offer Repair Private by application');
  assert(html.includes('Reply to start Repair Intensive'), 'no checkout link should fall back to a reply');
  r = clone(business); r.engagement = { plan_name: 'Repair Core', checkout_url: 'https://checkout.example.com/x' };
  const withRef = await renderReport(r, { config: { checkout_ref_param: 'ref' } });
  assert(withRef.files['report.html'].replace(/&#x2F;/g, '/').replace(/&#x3D;/g, '=').includes('https://checkout.example.com/x?ref=SAMPLE-B-2207'), 'report id not added to the checkout link');
  r = clone(business); r.engagement = { plan_name: 'Protect Managed' };
  html = (await renderReport(r)).files['report.html'];
  assert(html.includes('Upgrade') && !html.includes('Protection moving forward'), 'a Protect plan should offer an upgrade, not Protect again');
  r = clone(business); r.engagement = { plan_name: 'Repair Private', checkout_url: 'https://checkout.example.com/y' };
  expectError(r, /by application/);
  r = clone(business); r.engagement = { plan_name: 'Repair Core' };
  const hosts = validateReport({ ...r, engagement: { plan_name: 'Repair Core', checkout_url: 'https://evil.example.net/pay' } }, plans, { checkout_hosts: ['checkout.example.com'] });
  assert(hosts.errors.some((e) => /checkout_hosts/.test(e)), 'checkout host allowlist not enforced');
});

await check('plan rules v1.3: each rule picks the right plan', () => {
  const pick = (mut) => { const r = clone(business); mut(r); return recommendPlan(r); };
  const neg = (r, ids) => { for (const x of r.results) if (x.match === 'confirmed' && x.classification === 'negative' && !ids.includes(x.id)) x.classification = 'neutral'; r.findings = r.findings.filter((f) => f.evidence.every((id) => ids.includes(id))); r.plan.routes = [{ route: 'repair', reason: 'x' }]; };
  // Samples
  assert(recommendPlan(business).plan === 'Repair Core' && recommendPlan(business).rule === 'R7', 'roofing sample should be R7 Repair Core');
  assert(recommendPlan(personal).plan === 'Owner + Business', 'personal sample should be R4 Owner + Business');
  // R1 identity first
  let rec = pick((r) => { r.results = r.results.map((x) => (['r1', 'r6'].includes(x.id) ? x : { ...x, match: 'unresolved', classification: undefined })); r.findings = []; r.business_profile.status = 'found'; });
  assert(rec.rule === 'R1' && rec.plan === null, 'R1: ' + JSON.stringify(rec));
  // R0 (rules v1.3): a business with no Google Business Profile, and nothing negative pending, comes before R1
  rec = pick((r) => { r.results = r.results.map((x) => (['r1', 'r6'].includes(x.id) ? x : { ...x, match: 'unresolved', classification: undefined })); r.findings = []; });
  assert(rec.rule === 'R0' && rec.plan === 'Get Found on Google + AI' && /No Google Business Profile came up/.test(rec.reason) && /One payment, no monthly fee/.test(rec.reason), 'R0 missing: ' + JSON.stringify(rec));
  rec = pick((r) => { neg(r, []); r.findings = []; r.business_profile.status = 'unclaimed_verified'; });
  assert(rec.rule === 'R0' && rec.plan === 'Get Found on Google + AI' && /not claimed/.test(rec.reason) && /claims and verifies it/.test(rec.reason), 'R0 unclaimed: ' + JSON.stringify(rec));
  rec = pick((r) => { r.business_profile.status = 'missing'; });
  assert(rec.rule === 'R7', 'R0 never outranks harmful results of theirs: ' + rec.rule);
  rec = pick((r) => { neg(r, []); r.findings = []; r.results.find((x) => x.id === 'r7').match = 'unresolved'; r.results.find((x) => x.id === 'r7').classification = 'negative'; });
  assert(rec.rule !== 'R0', 'R0 waits while a negative result is unresolved: ' + rec.rule);
  for (const status of ['found', 'incomplete', 'duplicate', 'unknown', 'not_checked']) {
    rec = pick((r) => { neg(r, []); r.findings = []; r.business_profile.status = status; });
    assert(rec.rule !== 'R0', `R0 only for missing or unclaimed, not ${status}`);
  }
  assert(recommendPlan({ ...clone(personal), findings: [], results: personal.results.map((x) => ({ ...x, classification: x.classification === 'negative' ? 'neutral' : x.classification })) }).rule !== 'R0', 'R0 is for business audits only');
  // R2 crisis
  rec = pick((r) => { r.findings[0].route = 'crisis'; });
  assert(rec.rule === 'R2' && rec.plan === 'Crisis', 'R2: ' + JSON.stringify(rec));
  // R3 private
  rec = pick((r) => { r.plan.private_candidate = true; });
  assert(rec.rule === 'R3' && rec.plan === 'Repair Private', 'R3');
  // R6 plus: two serious findings
  rec = pick((r) => { r.findings[1].severity = 'high'; });
  assert(rec.rule === 'R6' && rec.plan === 'Repair Plus', 'R6: ' + rec.rule);
  // R5 intensive: three serious findings
  rec = pick((r) => { r.findings[1].severity = 'high'; r.findings[2].severity = 'high'; });
  assert(rec.rule === 'R5' && rec.plan === 'Repair Intensive', 'R5');
  // R8b (rules v1.2): one page-one negative, below the top three, not serious: Repair Core
  rec = pick((r) => { neg(r, ['r7']); r.findings = [{ ...r.findings.find((f) => f.id === 'f3') ?? business.findings[2], severity: 'medium' }]; });
  assert(rec.rule === 'R8b' && rec.plan === 'Repair Core', 'R8b: ' + JSON.stringify(rec));
  // R8a intro, negatives only past page one
  rec = pick((r) => { neg(r, ['r7']); r.results.find((x) => x.id === 'r7').position = 14; r.findings = []; });
  assert(rec.rule === 'R8a' && rec.plan === 'Repair Intro', 'R8a: ' + JSON.stringify(rec));
  // R9 build: clean and thin
  const noLookalikes = (r) => { for (const x of r.results) if (x.match === 'not_you') delete x.classification; };
  rec = pick((r) => { neg(r, []); r.findings = []; noLookalikes(r); r.business_profile.status = 'incomplete'; });
  assert(rec.rule === 'R9' && rec.plan === 'Build Starter', 'R9: ' + JSON.stringify(rec));
  // R10 protect optional: clean and strong
  rec = pick((r) => { neg(r, []); r.findings = []; noLookalikes(r); for (const x of r.results) if (x.match === 'confirmed') x.owned = true; for (const pr of r.presence) pr.status = 'found'; r.business_profile.status = 'found'; });
  assert(rec.rule === 'R10' && rec.plan === 'Protect Managed' && rec.optional, 'R10: ' + JSON.stringify(rec));
  // v1.4: an incomplete or duplicated Google Business Profile is a presence gap (all other profiles found, nothing owned on page one).
  for (const status of ['incomplete', 'duplicate']) {
    rec = pick((r) => { neg(r, []); r.findings = []; noLookalikes(r); for (const x of r.results) x.owned = false; for (const pr of r.presence) pr.status = 'found'; r.business_profile.status = status; });
    assert(rec.rule === 'R9' && rec.plan === 'Build Starter' && rec.reason.includes(status === 'incomplete' ? 'an incomplete Google Business Profile' : 'more than one Google Business Profile'), `R9 for a ${status} listing: ` + JSON.stringify(rec));
  }
  // v1.4: R10 under Visibility 70 never says "strong".
  rec = pick((r) => { neg(r, []); r.findings = []; noLookalikes(r); for (const x of r.results) x.owned = false; for (const pr of r.presence) pr.status = 'found'; r.business_profile.status = 'found'; });
  assert(rec.rule === 'R10' && !/strong/.test(rec.reason) && /key profiles and listings are in place/.test(rec.reason), 'R10 below 70 says strong: ' + JSON.stringify(rec));
});

await check('report shows why the plan was chosen; strategist override needs a reason', async () => {
  const { files } = await renderReport(business);
  assert(files['report.html'].includes('Why we recommend Repair Core:') && files['report.html'].includes('Chosen by PMB plan rules v1.4'), 'reason or rules note missing');
  assert(files['email-report.txt'].includes('Why we chose this:'), 'reason missing in text email');
  const r = clone(business); r.engagement = { plan_name: 'Repair Plus' };
  const w = await renderReport(r);
  assert(w.warnings.some((x) => /override_reason/.test(x)), 'override without a reason should warn');
  r.engagement.override_reason = 'The owner asked for wider coverage of review sites.';
  const ok = await renderReport(r);
  assert(!ok.warnings.some((x) => /override_reason/.test(x)) && ok.files['report.html'].includes('Chosen by your strategist'), 'override reason not shown');
});

await check('Branden call link: in plan options, closing block and emails when a booking link is set', async () => {
  const { files } = await renderReport(business, { config: { booking_url: 'https://booking.example.com/branden' } });
  const html = files['report.html'].replace(/&#x2F;/g, '/');
  assert((html.match(/Book a call with Branden/g) || []).length >= 2, 'call link missing from report');
  assert(files['email-report.html'].includes('Book a call with Branden'), 'call link missing from email');
  assert(files['email-report.txt'].includes('Book a call with Branden Condy, our founder: https://booking.example.com/branden'), 'call link missing from text email');
  const none = await renderReport(business, { config: { booking_url: '' } });
  assert(!none.files['report.html'].includes('Book a call with Branden') && none.files['report.html'].includes('Branden or our team'), 'without a link the report should offer a reply');
});

await check('clarity: page-1 bottom line with next step, removal labels, reading guide, next steps, why us, FAQ', async () => {
  const { files } = await renderReport(business, { config: { booking_url: 'https://booking.example.com/branden' } });
  const html = files['report.html'];
  const p1 = html.slice(0, html.indexOf('class="page-break"'));
  assert(p1.includes('The bottom line') && p1.includes('3 harmful results are on page one when people search your business name.'), 'bottom line missing from page 1');
  assert(p1.includes('Start Repair Core') && p1.includes('Book a call with Branden'), 'next step missing from page 1');
  assert(html.includes('Can it be removed?') && html.includes('May qualify for removal') && html.includes('Can be corrected or updated'), 'removal labels missing');
  assert(html.includes('What this could cost you:'), 'impact heading missing');
  // Our own rating is named as ours, so it is not read as the business's (9 Dec 2026).
  assert(p1.includes('Protect My Brand is rated 5.0 on Google · 14 client reviews') && html.includes('Protect My Brand has 14 client reviews on Google'), 'Google rating missing');
  assert(files['email-report.html'].includes('Protect My Brand is rated 5.0 on Google · 14 client reviews'), 'Google rating missing from email');
  // The rating links to our Google listing (report, both emails, why-us).
  const mapsLink = /href="https:(\/|&#x2F;)(\/|&#x2F;)www\.google\.com(\/|&#x2F;)maps\?cid(=|&#x3D;)6261469754020313663"/;
  assert(mapsLink.test(p1) && mapsLink.test(files['email-report.html']) && html.includes('Read the reviews'), 'Google rating does not link to the listing');
  assert(files['email-report.txt'].includes('reviews: https://www.google.com/maps?cid=6261469754020313663'), 'text email is missing the reviews link');
  for (const part of ['How to read this report', 'What happens next', 'Why Protect My Brand', 'Questions people ask', 'Can you remove these results?']) assert(html.includes(part), `missing section: ${part}`);
  const personalHtml = (await renderReport(personal)).files['report.html'];
  assert(personalHtml.replace(/&#39;/g, "'").includes("Can't be removed; can be pushed down"), 'not-removable label missing');
  assert(files['email-report.html'].includes('The bottom line') && files['email-report.html'].includes('What happens next'), 'email clarity sections missing');
  assert(files['email-report.txt'].includes('THE BOTTOM LINE') && files['email-report.txt'].includes('Can it be removed? May qualify for removal.'), 'text email clarity missing');
});

await check('emails: inlined styles, text version, address placeholder flagged, strict mode refuses', async () => {
  const { files, warnings } = await renderReport(business, { config: { physical_address: '' } });
  assert(/<td[^>]+style="[^"]*padding/.test(files['email-report.html']), 'styles were not inlined');
  assert(files['email-report.txt'].includes('Report SAMPLE-B-2207'), 'text email footer missing');
  assert(warnings.some((w) => /physical_address/.test(w)), 'missing address not flagged');
  let threw = false;
  try { await renderReport(business, { strict: true, config: { physical_address: '' } }); } catch { threw = true; }
  assert(threw, 'strict mode should refuse an email with no mailing address');
  const ok = await renderReport(business, { strict: false, config: { physical_address: '123 Example St, Miami, FL 33101' } });
  assert(!ok.files['email-report.html'].includes('mailing address required'), 'address not used');
});

await check('refuses: unknown result id, finding without a link, not-you evidence', () => {
  let r = clone(personal); r.findings[0].evidence = ['r99']; expectError(r, /unknown result id "r99"/);
  r = clone(personal); delete r.results.find((x) => x.id === 'r7').url; delete r.results.find((x) => x.id === 'r9').url; expectError(r, /has no URL/);
  r = clone(personal); r.findings[0].evidence = ['r5']; expectError(r, /marked "not you"/);
});

await check('refuses: confirmed result without a classification (schema)', () => {
  const r = clone(personal); delete r.results[0].classification; expectError(r, /classification/);
});

await check('tone: hard-hitting is allowed; fake deadlines, removal promises and guarantees are refused', () => {
  let r = clone(personal); r.summary.headline = 'Act now before this spreads.'; expectError(r, /act now/);
  r = clone(personal); r.findings[0].impact = 'Last chance to fix this before it spreads.'; expectError(r, /last chance/);
  r = clone(personal); r.findings[0].recommended_action = 'We will remove it within a week.'; expectError(r, /we will remove/);
  r = clone(personal); r.findings[0].impact = 'This could cost you every client who searches your name.';
  assert(!validateReport(r, plans).errors.length, 'truthful stakes ("could cost you") should be allowed');
  r = clone(personal); r.findings[0].recommended_action = 'We guarantee removal in 30 days.'; expectError(r, /banned language/);
  r = clone(personal); r.findings[0].recommended_action = 'Court opinions are not removed; we do not guarantee results.';
  assert(!validateReport(r, plans).errors.length, 'a negated guarantee should be allowed');
});

await check('refuses: business profile on a personal audit, unpublished plan names', () => {
  let r = clone(personal); r.business_profile = { status: 'missing' }; expectError(r, /only for business audits/);
  r = clone(personal); r.engagement = { plan_name: 'Protect Digital' }; expectError(r, /not a published plan/);
});

await check('confirmation email: requires https link, renders html and text', () => {
  const ok = renderConfirm(load('confirm.json'));
  assert(ok.files['email-confirm.html'].includes('Confirm and start my audit'), 'button missing');
  assert(ok.files['email-confirm.txt'].includes('https://www.protectmybrand.com/confirm?token=SAMPLE'), 'link missing in text');
  let threw = false;
  try { renderConfirm({ ...load('confirm.json'), confirm_url: 'http://insecure.example.com' }); } catch { threw = true; }
  assert(threw, 'an http confirm link should be refused');
});

await check('look-alikes (rules v1.1 R9a): someone else\'s bad press on page one is shown as not yours, and Build is recommended', async () => {
  const r = clone(personal);
  for (const x of r.results) if (x.match === 'confirmed' && x.classification === 'negative') x.classification = 'neutral';
  r.findings = []; r.plan.routes = [{ route: 'build', reason: 'Same-name press.' }];
  r.results.find((x) => x.id === 'r10').classification = 'negative';
  const rec = recommendPlan(r);
  assert(rec.rule === 'R9a' && rec.plan === 'Build Pro' && /different person with your name/.test(rec.reason) && /mistake it for you/.test(rec.reason), JSON.stringify(rec));
  const html = (await renderReport(r)).files['report.html'];
  assert(html.includes('Nothing harmful about you, but bad press about a different person with your name shows up when people search your name.'), 'bottom line missing');
  assert(html.includes('Not you, but people can mistake it for you.') && html.includes('Complaint: J. Avery Contracting'), 'look-alike list missing');
  assert(!/we will remove|can be removed for you/i.test(html), 'promised removal of someone else\'s page');
  assert(computeScore(r).reputation.value === 100, 'a look-alike was counted against the person');
  const lower = clone(r); lower.results.find((x) => x.id === 'r10').position = 7;
  assert(recommendPlan(lower).plan === 'Build Starter', 'one look-alike below the top three should be Build Starter');
  // A page about no one (an AI Overview that only repeats "<name> scam") is not a look-alike.
  const generic = clone(r);
  Object.assign(generic.results.find((x) => x.id === 'r10'), { not_you_reason: 'unrelated' });
  generic.results.push({ ...generic.results.find((x) => x.id === 'r10'), id: 'r_ai_echo', result_type: 'ai_overview', position: null, url: null, not_you_reason: 'unrelated' });
  assert(recommendPlan(generic).rule !== 'R9a', 'a page about no one was counted as a look-alike: ' + JSON.stringify(recommendPlan(generic)));
});

await check('readiness: both samples carry everything the report shows; a scan without AI answers is flagged', () => {
  for (const r of [personal, business]) { const c = checkReadiness(r); assert(c.ready && c.should.passed === c.should.total, `${r.report_id}: ${JSON.stringify(c.missing)}`); }
  const thin = clone(business); delete thin.ai_answers;
  const c = checkReadiness(thin);
  assert(!c.ready && c.missing.some((m) => m.key === 'ai.assistants') && c.missing.some((m) => m.key === 'ai.overview_text'), JSON.stringify(c.missing));
});

await check('screen layout: the web report has a viewport tag and the screen layer once; print is untouched; old stored reports get it once', async () => {
  const html = (await renderReport(clone(personal))).files['report.html'];
  assert(html.includes('<meta name="viewport" content="width=device-width, initial-scale=1">'), 'viewport tag missing');
  assert(html.split(SCREEN_MARK).length === 2, 'screen layer missing or added twice');
  assert(/<style id="pmb-screen-v1">\s*@media screen \{/.test(html), 'screen layer must sit inside @media screen so the PDF is unchanged');
  assert(withScreenLayout(html) === html, 'adding the layer twice changed the page');
  const old = html.replace(/<meta name="viewport"[^>]*>\n<style id="pmb-screen-v1">[\s\S]*?<\/style>\n/, '');
  assert(!old.includes(SCREEN_MARK) && withScreenLayout(old).split(SCREEN_MARK).length === 2, 'a stored report without the layer does not get it');
});

await check('nothing found is theirs (8 Dec 2026): one plain verdict with counts, a call as the next step, no plan steps, the searches listed', async () => {
  const none = clone(business);
  for (const x of none.results) { x.match = 'not_you'; x.classification = 'neutral'; x.owned = false; }
  none.findings = []; none.plan.routes = [{ route: 'build', reason: 'Build pages you control.' }]; delete none.engagement;
  none.identity = { ...none.identity, unresolved: [] };
  none.presence = [{ asset: 'Website', status: 'found', url: 'https://example.com/', note: 'AI answers cite your site, but it did not show up in the Google searches.' }];
  none.summary = { headline: 'SCANNER SUMMARY HEADLINE', text: 'scanner summary text' };
  none.business_profile = { status: 'found', eligibility: 'eligible' };
  const { files } = await renderReport(none);
  const html = files['report.html']; const txt = files['email-report.txt'];
  const name = none.subject.name;
  assert(html.includes(`People who search ${name} don’t find you.`) && txt.includes(`People who search ${name} don’t find you.`), 'verdict missing');
  assert(html.includes(`None of the ${none.results.length} results across`), 'verdict has no counts');
  assert(!html.includes('SCANNER SUMMARY HEADLINE') && !txt.includes('SCANNER SUMMARY HEADLINE'), 'a second verdict is still shown');
  const band = html.slice(html.indexOf('class="scoreband'), html.indexOf('</section>', html.indexOf('class="scoreband')));
  assert(!/<span>(Positive|Neutral|Negative)<\/span>/.test(band) && band.includes('<span>Not yours</span>'), 'empty sentiment counts or the wrong label in the score band');
  assert(html.includes('Exists, not in search'), 'a site AI cites but search does not show is marked Found');
  assert(html.includes('None of these results is your business.'), 'snapshot caption missing');
  assert(html.includes('What to do now') && !html.includes('Start the plan below') && !txt.includes('Start the plan below'), 'plan steps shown without a plan');
  assert(html.includes('Confirm what’s yours') && txt.includes('Next step: confirm what’s yours.'), 'no call as the next step');
  assert(html.includes('Why doesn’t my business show up?') && !html.includes('each finding above says which applies'), 'FAQ does not fit a clean audit');
  for (const q of none.search.queries) assert(html.includes(q.replace(/&/g, '&amp;').replace(/"/g, '&quot;').slice(0, 60)), `search not listed: ${q}`);
  assert(!html.includes('is-dim'), 'snapshot rows still faded');
});

await check('no Google Business Profile (rules v1.3 R0): the bottom line says so, and Get Found on Google + AI is the one-payment plan', async () => {
  const none = clone(business);
  for (const x of none.results) { x.match = 'not_you'; x.classification = 'neutral'; x.owned = false; }
  none.findings = []; none.plan.routes = [{ route: 'build', reason: 'Build pages you control.' }];
  none.identity = { ...none.identity, unresolved: [] };
  none.business_profile = { status: 'missing', eligibility: 'check_needed', note: 'No Google Business Profile came up for "Example Roofing" in Clearwater.' };
  const { files } = await renderReport(none);
  const html = files['report.html']; const txt = files['email-report.txt'];
  assert(html.includes('Your business doesn’t show up on Google Maps.') && txt.includes('Your business doesn’t show up on Google Maps.'), 'Maps headline missing');
  assert(html.includes('No Google Business Profile came up for your business') && html.includes(`People who search ${none.subject.name} don’t find you.`), 'bottom line misses the profile or the search verdict');
  assert(html.includes('Why we recommend Get Found on Google + AI:') && html.includes('$649') && html.includes('Chosen by PMB plan rules v1.4'), 'Get Found plan not offered with its price');
  const links = html.replace(/&#x2F;/g, '/');
  assert(links.includes('checkout.example.com/pmb/recommended'), 'no checkout link for the plan');
  assert(html.includes('<li>Bing Places and Apple Business Connect listings</li>'), 'includes list not split at semicolons');
  assert(!links.includes('checkout.example.com/pmb/upgrade') && !links.includes('checkout.example.com/pmb/protect-managed'), 'upgrade or Protect links shown for a one-payment plan');
  assert(html.includes('What happens after you start Get Found on Google + AI') && html.includes('We claim or set up your profile'), 'one-time steps missing');
  for (const monthly of ['Plans are billed monthly', 'A monthly report with links and positions', 'first monthly report', 'Each month you see what changed']) {
    assert(!html.includes(monthly) && !txt.includes(monthly), `monthly wording on a one-payment plan: ${monthly}`);
  }
  assert(html.includes('It is one payment, with no monthly fee and nothing to cancel.'), 'one-payment FAQ missing');
  assert(!html.includes('Confirm what’s yours'), 'still sends them to a call instead of the plan');
  const unclaimed = clone(none);
  unclaimed.business_profile = { status: 'unclaimed_verified', eligibility: 'eligible', url: 'https://www.google.com/maps?cid=123' };
  const u = (await renderReport(unclaimed)).files['report.html'];
  assert(u.includes('Your Google business listing isn’t claimed.') && u.includes('claims and verifies it'), 'unclaimed wording missing');
  const repair = clone(business);
  repair.business_profile = { status: 'missing', eligibility: 'check_needed' };
  const rp = (await renderReport(repair)).files['report.html'];
  assert(rp.includes('Why we recommend Repair Core:') && rp.includes('No Google Business Profile came up for your business'), 'with harmful results, repair stays the plan and the profile gap is one more sentence');
});

await check('scanner fields (8 Dec 2026): ranking=false shows "Exists, not in search", unrelated pages say "Not about you", ratings of their results listed', async () => {
  const r = clone(business);
  r.presence = [{ asset: 'Website', status: 'found', url: 'https://example.com/', ranking: false }];
  const other = r.results.find((x) => x.match === 'not_you') ?? r.results[0];
  Object.assign(other, { match: 'not_you', classification: 'neutral', not_you_reason: 'unrelated' });
  if (!r.snapshot.rows.includes(other.id)) r.snapshot.rows[r.snapshot.rows.length - 1] = other.id;
  const mine = r.results.find((x) => x.match === 'confirmed' && x.url);
  mine.rating = { value: 4.6, count: 31 };
  const { validateReport: v } = await import('./render.mjs');
  const { errors } = v(r);
  assert(!errors.length, 'new fields refused: ' + errors.join('; '));
  const html = (await renderReport(r)).files['report.html'];
  assert(html.includes('Exists, not in search'), 'ranking=false not shown');
  assert(html.includes('Not about you'), 'unrelated label missing');
  assert(html.includes('4.6 / 5') && html.includes('>31<'), 'rating of their own result missing');
});

await check('9 Dec 2026 review: thin-presence bottom line names what is thin, confirmed results are listed, no "....", whole-sentence AI excerpts, exact-phrase search labelled', async () => {
  const thin = clone(business);
  for (const x of thin.results) {
    if (thin.snapshot.rows.includes(x.id)) { x.match = 'not_you'; x.owned = false; }
    if (x.classification === 'negative') x.classification = 'neutral';
  }
  thin.findings = []; thin.plan.routes = [{ route: 'build', reason: 'Build pages you control.' }]; delete thin.engagement;
  thin.identity = { ...thin.identity, unresolved: [] };
  thin.presence = (thin.presence ?? []).map((p) => ({ ...p, status: 'missing', url: undefined }));
  thin.business_profile = { status: 'found', eligibility: 'eligible' };
  const kept = thin.results.find((x) => x.match === 'confirmed' && x.result_type !== 'ai_overview' && x.url);
  thin.working = [{ title: 'Harbor Point Roofing Wins Local Award ...', text: 'A local paper names the business.', result_ids: [kept.id] }];
  thin.ai_answers[1].answer_excerpt = 'Harbor Point Roofing is a Clearwater roofer. Reviews are mostly good.\n- Other review…';
  thin.ai_answers[0].citations = ['https://www.google.com/search?q=product&ibp=oshop', ...(thin.ai_answers[0].citations ?? [])];
  const { files, view } = await renderReport(thin);
  const html = files['report.html'];
  assert(!html.includes('very little'), 'the bottom line still says people find very little');
  assert(view.bottom.headline === 'Nothing harmful was found, but your business is not on page one when people search its name.' &&
    /^\d+ results are confirmed as your business, but none of them shows up on page one for “Harbor Point Roofing”\. Visibility is \d+\/100\.$/.test(view.bottom.text), 'the bottom line does not say the business is missing from page one: ' + view.bottom.headline + ' | ' + view.bottom.text);
  assert(html.includes('<b>Your business:</b> <a href=') && html.includes(kept.url.replace(/\//g, '&#x2F;').slice(0, 30)), 'the identity check does not list the confirmed results');
  assert(html.includes('Harbor Point Roofing Wins Local Award…') && !html.includes('....') && !html.includes('Award ...') && !html.includes('Award….'), 'a cut title still ends in four dots');
  assert(html.includes('Reviews are mostly good.') && !html.includes('Other review'), 'a cut-off AI excerpt is not ended at its last full sentence');
  assert(html.includes('&quot;Harbor Point Roofing&quot; (exact phrase)'), 'the exact-phrase search is not labelled');
  assert(!html.includes('oshop'), 'a Google Shopping link is shown as an AI source');
});

await check('10 Dec 2026: an AI answer we could not get is named plainly in "not checked"', async () => {
  const r = structuredClone(personal);
  r.not_checked = ['ai: ChatGPT did not answer', 'ai: Perplexity not assessed'];
  const { files, view } = await renderReport(r);
  const html = files['report.html'];
  assert(view.not_checked_text.includes('ChatGPT: it did not answer during this check') && view.not_checked_text.includes('Perplexity: its answer could not be reviewed'), 'not checked text: ' + view.not_checked_text);
  assert(!html.includes('ai: ChatGPT'), 'the raw "ai: ChatGPT" label reached the report');
});

await check('10 Dec 2026 review: an unresolved Google link shows its real site, and a bare-link title names the site', async () => {
  const r = structuredClone(personal);
  const mine = r.results.find((x) => x.match === 'confirmed' && x.result_type !== 'ai_overview' && x.url);
  mine.url = 'https://google.com/goto?url=CAESZQHEIkXXElliC6YZQOXw&gsessionid=abc';
  mine.publisher = 'mine.example';
  mine.title = 'Terms of Use - Mine';
  const other = r.results.find((x) => x.match === 'not_you') ?? r.results.find((x) => x.match !== 'confirmed');
  r.identity = { ...r.identity, not_you: [...(r.identity?.not_you ?? []), { label: 'https://www.dms.myflorida.com/media/state_purchasi...', result_ids: [other.id] }] };
  const { files, view } = await renderReport(r);
  const html = files['report.html'];
  const listed = view.identity.confirmed_list.find((x) => x.title === 'Terms of Use - Mine');
  assert(listed && listed.where.startsWith('mine.example'), 'the confirmed result is not listed under its real site: ' + JSON.stringify(listed));
  assert(!view.identity.confirmed_list.some((x) => /^google\.com/.test(x.where)), 'a confirmed result is listed under google.com');
  assert(view.identity.not_you.some((x) => x.label === 'A page on dms.myflorida.com') && !html.includes('state_purchasi'), 'a bare-link title is shown as a raw link');
});

await check('a report with findings keeps its plan steps and removal FAQ', async () => {
  const { files } = await renderReport(personal);
  assert(files['report.html'].includes('Start the plan below') && files['report.html'].includes('each finding above says which applies'), 'plan steps or removal FAQ lost');
  assert(!files['report.html'].includes('What to do now'), 'call-first steps shown with a plan');
});

console.log(failed ? `\n${failed} report-kit check(s) failed` : '\nAll report-kit checks passed');
process.exit(failed ? 1 : 0);
