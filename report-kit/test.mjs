// Report kit checks: samples validate and render, counts and scores reconcile,
// plan offers and checkout links are right, and bad data is refused.
// Needs dist/plans.json: run `npm run build` first. Run: npm run test:report
import { readFileSync } from 'node:fs';
import { validateReport, renderReport, renderConfirm, computeCounts, loadPlans } from './render.mjs';
import { computeScore } from './score.mjs';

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

await check('score v1.0: computed from evidence, kept apart, shown with its working', async () => {
  const p = computeScore(personal);
  assert(p.reputation.value === 58 && p.reputation.band === 'Mixed' && p.reputation.confidence === 'High', JSON.stringify(p.reputation));
  assert(p.visibility.value === 63 && p.visibility.possible === 80, JSON.stringify(p.visibility));
  const b = computeScore(business);
  assert(b.reputation.value === 44 && b.reputation.band === 'Needs attention', JSON.stringify(b.reputation));
  assert(b.visibility.value === 31 && b.visibility.band === 'Thin', JSON.stringify(b.visibility));
  const { files } = await renderReport(personal);
  assert(/58<\/b><span>\/100/.test(files['report.html']), 'reputation score not on page 1');
  assert(files['report.html'].includes('How your scores are calculated'), 'score working missing');
  assert(/Reputation score: 58\/100/.test(files['email-report.txt']), 'score missing from text email');
  // Absent online is never scored as a risk.
  const thin = clone(business);
  thin.results = thin.results.filter((x) => ['r1', 'r4', 'r6'].includes(x.id));
  thin.snapshot.rows = ['r1', 'r4']; thin.findings = []; thin.working = []; thin.identity = {};
  thin.plan.routes = [{ route: 'build', reason: 'Thin presence.' }]; delete thin.engagement;
  const t = computeScore(thin);
  assert(!t.reputation.scored && t.reputation.band === 'Not scored', 'thin presence was scored as a reputation risk');
  const tv = await renderReport(thin);
  assert(tv.files['report.html'].includes('Not scored: too few verified results'), 'not-scored label missing');
});

await check('plan offers: recommended + upgrade + protection, each with its own checkout', async () => {
  const { files } = await renderReport(business);
  const html = files['report.html'].replace(/&#x2F;/g, '/').replace(/&#x3D;/g, '=');
  for (const [label, url] of [['Start Repair Core', 'checkout.example.com/pmb/repair-core'], ['Upgrade to Repair Plus', 'checkout.example.com/pmb/repair-plus'], ['Add Protect Managed', 'checkout.example.com/pmb/protect-managed']]) {
    assert(html.includes(label), `missing offer button "${label}"`);
    assert(html.includes(url), `missing checkout link ${url}`);
  }
  assert(html.includes('+$1,250/mo over Repair Core'), 'upgrade difference missing');
  assert(html.includes('Together with Repair Core: $2,997/mo'), 'protection total missing');
  const mail = files['email-report.html'].replace(/&#x2F;/g, '/');
  assert(mail.includes('Start Repair Core') && mail.includes('Upgrade to Repair Plus') && mail.includes('Add Protect Managed'), 'email offers missing');
  assert(files['email-report.txt'].includes('Upgrade to Repair Plus: https://checkout.example.com/pmb/repair-plus'), 'text email offers missing');
});

await check('plan offers: defaults, apply-only upgrade, reply fallback, reference parameter', async () => {
  let r = clone(business); r.engagement = { plan_name: 'Repair Intensive' };
  let html = (await renderReport(r)).files['report.html'];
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

await check('emails: inlined styles, text version, address placeholder flagged, strict mode refuses', async () => {
  const { files, warnings } = await renderReport(business);
  assert(/<td[^>]+style="[^"]*padding/.test(files['email-report.html']), 'styles were not inlined');
  assert(files['email-report.txt'].includes('Report SAMPLE-B-2207'), 'text email footer missing');
  assert(warnings.some((w) => /physical_address/.test(w)), 'missing address not flagged');
  let threw = false;
  try { await renderReport(business, { strict: true }); } catch { threw = true; }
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

await check('refuses: fear or urgency language, and guarantees', () => {
  let r = clone(personal); r.summary.headline = 'Act now before this spreads.'; expectError(r, /act now/);
  r = clone(personal); r.findings[0].impact = 'This could cost you every client.'; expectError(r, /could cost you/);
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

console.log(failed ? `\n${failed} report-kit check(s) failed` : '\nAll report-kit checks passed');
process.exit(failed ? 1 : 0);
