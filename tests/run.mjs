// End-to-end tests for the free-scan flow and tracking rules (brief §13.8).
//
// The built site (dist/) is served to the browser AS IF it were
// www.protectmybrand.com (or the staging / a preview host), and every external
// call is intercepted: the Railway API, Turnstile, the Google tag, and the
// ChatGPT pixel are all mocked. Nothing leaves this machine. No real scan is
// ever submitted. Any unexpected outside request fails the run.
//
// Run: npm run build && npm test
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch {
  ({ chromium } = require('/opt/node-tools/node_modules/playwright'));
}

const DIST = new URL('../dist/', import.meta.url).pathname;
const PROD = 'https://www.protectmybrand.com';
const STAGING = 'https://pmb-v2-staging.vercel.app';
const PREVIEW = 'https://pmb-preview-123.vercel.app';
const PROD_API = 'https://fabulous-comfort-production-e923.up.railway.app';
const STAGING_API = 'https://fabulous-comfort-staging.up.railway.app';
const CONVERSION = 'AW-16453829164/OSawCO70iYIdEKyE5qU9';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml' };

const TURNSTILE_STUB = `window.turnstile = {
  render: function (el, opts) {
    if (window.__captchaError) { setTimeout(function () { opts['error-callback'](window.__captchaError); }, 20); return 'w1'; }
    if (!window.__noCaptcha) setTimeout(function () { opts.callback('test-turnstile-token'); }, window.__captchaDelay || 20);
    return 'w1';
  },
  reset: function () {}
};`;

// Records gtag/oaiq calls in sessionStorage so they survive the redirect to /thank-you.
const RECORDER = `(() => {
  const save = (entry) => { try { const all = JSON.parse(sessionStorage.getItem('__events') || '[]'); all.push(entry); sessionStorage.setItem('__events', JSON.stringify(all)); } catch (_) {} };
  const clean = (args) => Array.from(args).map((a) => (a && typeof a === 'object') ? Object.fromEntries(Object.entries(a).filter(([, v]) => typeof v !== 'function')) : a);
  const dl = []; const push = dl.push.bind(dl);
  dl.push = function (args) { save(['gtag', ...clean(args)]); return push(args); };
  window.dataLayer = dl;
  let real;
  Object.defineProperty(window, 'oaiq', { configurable: true,
    get() { return real; },
    set(fn) { const wrapped = function () { save(['oaiq', ...clean(arguments)]); return fn.apply(this, arguments); }; wrapped.q = fn.q; real = wrapped; } });
})();`;

function serve(route, url) {
  let path = decodeURIComponent(url.pathname);
  let file = join(DIST, path.endsWith('/') ? path + 'index.html' : path);
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(DIST, path + '.html');
  if (!existsSync(file)) return route.fulfill({ status: 404, contentType: 'text/html', body: readFileSync(join(DIST, '404.html')) });
  return route.fulfill({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
}

async function setup(browser, { host = PROD, intake, consent = 'granted', turnstile = 'stub', pending = () => ({ status: 'none' }) } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/New_York' });
  const log = { intake: [], lead: [], pending: [], external: [], tagLoads: [], unexpected: [] };
  await context.addInitScript(RECORDER);
  if (consent) await context.addInitScript(`try { localStorage.setItem('pmbConsent', '${consent}'); } catch (_) {}`);
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    const origin = url.origin;
    if ([PROD, STAGING, PREVIEW].includes(origin) && url.pathname === '/api/lead') {
      log.lead.push({ origin, body: JSON.parse(route.request().postData() || '{}') });
      return route.fulfill({ status: 202, contentType: 'application/json', body: '{"ok":true}' });
    }
    if ([PROD, STAGING, PREVIEW].includes(origin) && url.pathname === '/api/identity-pending') {
      log.pending.push(JSON.parse(route.request().postData() || '{}'));
      const reply = pending(log.pending.length);
      return route.fulfill({ status: reply.http || 200, contentType: 'application/json', body: JSON.stringify(reply) });
    }
    if ([PROD, STAGING, PREVIEW].includes(origin)) return serve(route, url);
    if (origin === PROD_API || origin === STAGING_API) {
      const body = route.request().postData();
      log.intake.push({ origin, path: url.pathname, method: route.request().method(), body: body ? JSON.parse(body) : null });
      const reply = await intake(log.intake.length, JSON.parse(body || '{}'));
      if (reply === 'network') return route.abort('failed');
      return route.fulfill({ status: reply.status || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(reply.json || {}) });
    }
    if (origin === 'https://challenges.cloudflare.com' && turnstile === 'abort') return route.abort('blockedbyclient');
    if (origin === 'https://challenges.cloudflare.com') return route.fulfill({ status: 200, contentType: 'text/javascript', body: TURNSTILE_STUB });
    if (origin === 'https://www.googletagmanager.com' || origin === 'https://bzrcdn.openai.com') {
      log.tagLoads.push(url.href);
      return route.fulfill({ status: 200, contentType: 'text/javascript', body: '/* stub */' });
    }
    log.unexpected.push(url.href);
    return route.abort('blockedbyclient');
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { context, page, log, errors, host };
}

const events = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('__events') || '[]'));
const conversions = (list) => list.filter((e) => e[0] === 'gtag' && e[1] === 'event' && e[2] === 'conversion');
const leads = (list) => list.filter((e) => e[0] === 'oaiq' && e[1] === 'measure' && e[2] === 'lead_created');

// The personal/business selector is off at launch (needs backend approval).
// If it is ever switched on, pick a path so the flow still completes.
async function choosePathIfNeeded(page, path = 'personal') {
  const state = await page.evaluate(() => ({
    has: !!document.querySelector('input[name="audit_path"]'),
    picked: !!document.querySelector('input[name="audit_path"]:checked'),
  }));
  if (state.has && !state.picked) await page.click(`label:has(#scanPath${path === 'business' ? 'Business' : 'Personal'})`);
}

async function fillAndSubmit(page, { name, email = 'test@example.com', skipConsent = false, path = 'personal' } = {}) {
  await choosePathIfNeeded(page, path);
  if (name !== undefined) await page.fill('#scanSubject', name);
  await page.fill('#scanEmail', email);
  await page.click('[data-next]');
  await page.waitForSelector('#scanCity', { state: 'visible' });
  await page.fill('#scanCity', 'Miami');
  await page.fill('#scanRegion', 'FL');
  await page.selectOption('#scanAge', '35-44');
  await page.fill('#scanSocial', '@testhandle');
  // Common names open this section on their own; make sure it is open either way.
  await page.evaluate(() => { const d = document.querySelector('.match-help'); if (d) d.open = true; });
  await page.fill('#scanOtherNames', 'Tester');
  await page.fill('#scanWebsite', 'example.com');
  if (!skipConsent) await page.check('input[name="search_consent"]');
  await page.waitForTimeout(80); // stub Turnstile resolves after 20 ms
  await page.click('#deliveryForm [type="submit"]');
}

const results = [];
async function test(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return; // ONLY=<part of a test name> runs just that test
  const browser = await chromium.launch();
  try { await fn(browser); results.push([name, true]); console.log(`  ok  ${name}`); }
  catch (error) { results.push([name, false]); console.log(`FAIL  ${name}\n      ${error.message.split('\n').join('\n      ')}`); }
  finally { await browser.close(); }
}
function assert(cond, message) { if (!cond) throw new Error(message); }

const accepted = () => ({ json: { request_id: 'req_123', scan_session_token: 'tok_abc' } });

console.log('Free-scan flow (all network mocked):');

await test('Home hero → dialog → accepted scan: same payload, conversions fire once, thank-you personalized', async (browser) => {
  const { page, log, errors } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/');
  await page.fill('#heroScan', 'Alex Rivera');
  await page.click('form[data-quick-scan] button[type="submit"]');
  await page.waitForSelector('#scanDialog[open]');
  assert(await page.inputValue('#scanSubject') === 'Alex Rivera', 'name was not pre-filled');
  await fillAndSubmit(page, {});
  await page.waitForURL(PROD + '/thank-you', { timeout: 5000 });
  assert(log.intake.length === 1, `expected 1 intake call, got ${log.intake.length}`);
  const body = log.intake[0].body;
  // Approved 30 Nov 2026 (Cody and Branden): structured identity fields (sendIdentityFields).
  const expectedKeys = ['display_name', 'business_name', 'intake_version', 'age', 'age_range', 'social_profile', 'specific_issue', 'primary_concern', 'concerns', 'handles', 'city', 'state', 'email', 'website_domain', 'submission_id', 'client_request_id', 'captcha_token', 'search_consent', 'businesses'];
  assert(JSON.stringify(Object.keys(body)) === JSON.stringify(expectedKeys), 'payload keys changed: ' + Object.keys(body).join(','));
  assert(log.intake[0].origin === PROD_API && log.intake[0].path === '/public/free-scan', 'wrong intake endpoint');
  assert(body.display_name === 'Alex Rivera' && body.business_name === null && body.intake_version === 2 && body.age === null, 'fixed fields wrong');
  assert(body.age_range === '35-44' && body.city === 'Miami' && body.state === 'FL' && body.email === 'test@example.com', 'form fields wrong: ' + JSON.stringify({ age: body.age_range, city: body.city, state: body.state, email: body.email }));
  assert(body.social_profile === '@testhandle' && body.primary_concern === '' && body.website_domain === 'example.com' && JSON.stringify(body.handles) === '["testhandle"]' && JSON.stringify(body.businesses) === '[]', 'optional fields wrong: ' + JSON.stringify([body.handles, body.businesses, body.website_domain]));
  assert(JSON.stringify(body.concerns) === JSON.stringify(['bad_reviews', 'arrest_court', 'old_news', 'explicit_content', 'negative_articles']), 'concerns list changed');
  assert(body.specific_issue === 'Other names: Tester\nWebsite or business: example.com\nAudit path: Personal', 'notes not built like the live client: ' + JSON.stringify(body.specific_issue));
  assert(body.captcha_token === 'test-turnstile-token' && body.search_consent === true, 'captcha/consent wrong');
  assert(/^[0-9a-f-]{36}$/.test(body.submission_id) && /^[0-9a-f-]{36}$/.test(body.client_request_id), 'ids missing');
  const ev = await events(page);
  const conv = conversions(ev);
  assert(conv.length === 1, `expected 1 Ads conversion, got ${conv.length}`);
  assert(conv[0][3].send_to === CONVERSION && conv[0][3].transaction_id === body.submission_id, 'conversion payload wrong');
  const lead = leads(ev);
  assert(lead.length === 1 && lead[0][4].event_id === body.submission_id, 'ChatGPT lead event wrong');
  assert(ev.some((e) => e[0] === 'gtag' && e[1] === 'set' && e[2] === 'user_data'), 'enhanced conversions user_data not set');
  assert(await page.textContent('#thankYouHeadline') === 'Alex, your audit is running.', 'thank-you not personalized');
  assert(/test@example\.com/.test(await page.textContent('#thankYouDelivery')), 'thank-you email missing');
  // Delivery timer (Cody, 9 Dec 2026): starts near 5:00 from acceptance (10:00 until 9 Dec, 20:00 until 2 Dec 2026), and says what to do next.
  const clock = await page.textContent('#tyClock');
  assert(/^(5:00|4:[0-5]\d)$/.test(clock.trim()), `thank-you timer should start near 5:00, got ${clock}`);
  assert(/check your email shortly/i.test(await page.textContent('#tyDo')), 'thank-you next step missing');
  await page.reload();
  assert(/^(5:00|4:[0-5]\d)$/.test((await page.textContent('#tyClock')).trim()), 'thank-you timer restarted or broke on reload');
  assert(log.lead.length === 1, `expected 1 lead copy for our flows, got ${log.lead.length}`);
  const lc = log.lead[0].body;
  assert(lc.environment === 'production' && lc.email === 'test@example.com' && lc.subject === 'Alex Rivera' && lc.audit_type === 'personal', 'lead copy fields wrong: ' + JSON.stringify(lc));
  assert(lc.submission_id === body.submission_id && typeof lc.scan_session_token === 'string' && lc.scan_session_token.length > 0, 'lead copy missing ids');
  assert(!('captcha_token' in lc), 'lead copy must not carry the captcha token');
  assert(log.unexpected.length === 0, 'unexpected requests: ' + log.unexpected.join(', '));
  assert(errors.length === 0, 'page errors: ' + errors.join(' | '));
});

await test('Confirmation required: confirm step shows, NO conversions fire', async (browser) => {
  const { page, log } = await setup(browser, { intake: () => ({ json: { confirmation_required: true } }) });
  await page.goto(PROD + '/free-scan');
  await fillAndSubmit(page, { name: 'Jordan Lee' });
  await page.waitForSelector('[data-step="confirm-email"]:not([hidden])');
  assert(/We sent a confirmation link to test@example\.com/.test(await page.textContent('#confirmEmailDetail')), 'confirm copy wrong');
  await page.waitForTimeout(1200);
  const ev = await events(page);
  assert(conversions(ev).length === 0 && leads(ev).length === 0, 'conversion fired before the scan started');
  assert(page.url() === PROD + '/free-scan', 'navigated away');
  assert(log.intake.length === 1, 'intake not called once');
  assert(log.lead.length === 0, 'lead copy sent before the scan started');
});

await test('verification_required without token is treated as confirmation (no conversions)', async (browser) => {
  const { page } = await setup(browser, { intake: () => ({ json: { verification_required: true, duplicate: true } }) });
  await page.goto(PROD + '/free-scan');
  await fillAndSubmit(page, { name: 'Jordan Lee' });
  await page.waitForSelector('[data-step="confirm-email"]:not([hidden])');
  assert(/already sent/.test(await page.textContent('#confirmEmailDetail')), 'duplicate copy missing');
  assert(conversions(await events(page)).length === 0, 'conversion fired');
});

await test('API error (rate-limit): error shown, no conversions', async (browser) => {
  const { page } = await setup(browser, { intake: () => ({ status: 429, json: { error: 'rate-limit' } }) });
  await page.goto(PROD + '/free-scan');
  await fillAndSubmit(page, { name: 'Jordan Lee' });
  await page.waitForSelector('[data-status-error]:not([hidden])');
  assert(/Too many audits/.test(await page.textContent('[data-error-title]')), 'error copy wrong');
  assert(conversions(await events(page)).length === 0, 'conversion fired on error');
});

await test('200 OK without token (scan-session): error, no conversions', async (browser) => {
  const { page } = await setup(browser, { intake: () => ({ json: {} }) });
  await page.goto(PROD + '/free-scan');
  await fillAndSubmit(page, { name: 'Jordan Lee' });
  await page.waitForSelector('[data-status-error]:not([hidden])');
  assert(conversions(await events(page)).length === 0, 'conversion fired');
});

await test('Network failure → retry reuses client_request_id → accepted', async (browser) => {
  const { page, log } = await setup(browser, { intake: (n) => (n <= 2 ? 'network' : accepted()) });
  await page.goto(PROD + '/free-scan');
  await fillAndSubmit(page, { name: 'Jordan Lee' });
  await page.waitForSelector('[data-status-error]:not([hidden])');
  assert(log.intake.length === 2, 'client should retry once automatically on network error');
  await page.click('#retryScan');
  await page.waitForURL(PROD + '/thank-you', { timeout: 5000 });
  assert(log.intake[2].body.client_request_id === log.intake[0].body.client_request_id, 'client_request_id not reused');
  assert(conversions(await events(page)).length === 1, 'expected exactly one conversion');
});

await test('Validation: missing consent and missing Turnstile both block submit', async (browser) => {
  const { page, log } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/free-scan');
  await fillAndSubmit(page, { name: 'Jordan Lee', skipConsent: true });
  await page.waitForSelector('#formValidationMessage:not([hidden])');
  assert(/authorize the search/.test(await page.textContent('#formValidationMessage')), 'consent error missing');
  await page.evaluate(() => { window.__noCaptcha = true; });
  const { page: page2, log: log2 } = await setup(browser, { intake: accepted });
  await page2.addInitScript('window.__noCaptcha = true; window.PMB_DEBUG_EVENTS = []');
  await page2.goto(PROD + '/free-scan');
  await fillAndSubmit(page2, { name: 'Jordan Lee' });
  await page2.waitForSelector('#captchaMessage:not([hidden])');
  assert(log.intake.length === 0 && log2.intake.length === 0, 'intake was called despite blocking errors');
  const failed = await page2.evaluate(() => window.PMB_DEBUG_EVENTS.filter((e) => e[0] === 'scan_check_failed').map((e) => e[1].reason));
  assert(failed.join(',') === 'blocked_submit', 'blocked submit not counted once: ' + failed.join(','));
});

await test('GA4 funnel: step 2 and a failed security check are each counted once per visitor, with the reason', async (browser) => {
  const reached = async (page) => page.evaluate(() => window.PMB_DEBUG_EVENTS.filter((e) => e[0] === 'scan_reached_step_2').length);
  const failures = async (page) => page.evaluate(() => window.PMB_DEBUG_EVENTS.filter((e) => e[0] === 'scan_check_failed').map((e) => e[1]));
  const toStep2 = async (page) => {
    await choosePathIfNeeded(page);
    await page.fill('#scanSubject', 'Jordan Lee');
    await page.fill('#scanEmail', 'test@example.com');
    await page.click('[data-next]');
    await page.waitForSelector('#scanCity', { state: 'visible' });
    await page.waitForTimeout(150);
  };
  // Passing check: step 2 counted once even after going back and forward; no failure.
  const ok = await setup(browser, { intake: accepted });
  await ok.page.addInitScript('window.PMB_DEBUG_EVENTS = []');
  await ok.page.goto(PROD + '/free-scan');
  await toStep2(ok.page);
  await ok.page.click('[data-back]');
  await ok.page.click('[data-next]');
  await ok.page.waitForTimeout(150);
  assert(await reached(ok.page) === 1, 'step 2 not counted exactly once');
  assert((await failures(ok.page)).length === 0, 'failure counted on a passing check');
  // Cloudflare error: counted once with its code.
  const err = await setup(browser, { intake: accepted });
  await err.page.addInitScript("window.PMB_DEBUG_EVENTS = []; window.__captchaError = '110200'");
  await err.page.goto(PROD + '/free-scan');
  await toStep2(err.page);
  await err.page.waitForSelector('#captchaMessage:not([hidden])');
  const e1 = await failures(err.page);
  assert(e1.length === 1 && e1[0].reason === 'error' && e1[0].error_code === '110200', 'error not counted: ' + JSON.stringify(e1));
  // The check never loads (blocked script).
  const blocked = await setup(browser, { intake: accepted, turnstile: 'abort' });
  await blocked.page.addInitScript('window.PMB_DEBUG_EVENTS = []');
  await blocked.page.goto(PROD + '/free-scan');
  await toStep2(blocked.page);
  await blocked.page.waitForTimeout(300);
  const b1 = await failures(blocked.page);
  assert(b1.length === 1 && b1[0].reason === 'script_blocked', 'blocked script not counted: ' + JSON.stringify(b1));
  for (const s of [ok, err, blocked]) assert(s.log.intake.length === 0, 'intake called');
});

await test('Clicking before the security check finishes still submits once it passes (no second click)', async (browser) => {
  const { page, log } = await setup(browser, { intake: accepted });
  await page.addInitScript('window.__captchaDelay = 2500');
  await page.goto(PROD + '/free-scan');
  await fillAndSubmit(page, { name: 'Jordan Lee' });
  assert(/Finishing the security check/.test(await page.textContent('#deliveryForm [type="submit"]')), 'button does not say it is waiting');
  await page.waitForURL(PROD + '/thank-you', { timeout: 8000 });
  assert(log.intake.length === 1, `expected 1 intake call, got ${log.intake.length}`);
});

await test('Step 1 requires a valid email before step 2', async (browser) => {
  const { page } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/free-scan');
  await page.fill('#scanSubject', 'Jordan Lee');
  await page.fill('#scanEmail', 'not-an-email');
  await page.click('[data-next]');
  await page.waitForSelector('#formValidationMessage:not([hidden])');
  assert(await page.isHidden('#scanCity'), 'step 2 opened with a bad email');
});

await test('Presence variant (/lp/local-business): presence copy + notes pre-fill, same endpoint', async (browser) => {
  const { page, log } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/lp/local-business');
  await page.fill('#scan-local-business', 'Sunrise Bakery');
  await page.click('form[data-quick-scan] button[type="submit"]');
  await page.waitForSelector('#scanDialog[open]');
  assert(await page.textContent('#scanTitle') === 'Start your free presence audit.', 'presence title missing');
  await fillAndSubmit(page, {});
  await page.waitForURL(PROD + '/thank-you', { timeout: 5000 });
  assert(log.intake[0].path === '/public/free-scan', 'presence used a different endpoint');
  assert(log.intake[0].body.specific_issue.startsWith('Presence scan: check for a missing or unclaimed Business Profile and a thin name search.'), 'presence note missing: ' + JSON.stringify(log.intake[0].body.specific_issue));
  assert(/\nAudit path: Business$/.test(log.intake[0].body.specific_issue), 'business audit path missing from the notes: ' + JSON.stringify(log.intake[0].body.specific_issue));
  assert(Object.keys(log.intake[0].body).length === 19, 'an API field was added or removed');
});

await test('/free-scan?variant=presence swaps the page headline', async (browser) => {
  const { page } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/free-scan?variant=presence');
  assert(await page.textContent('h1') === 'Start your free presence audit.', 'headline not swapped');
});

await test('No personal/business picker; the page sets the audit path in the notes', async (browser) => {
  const { page, log } = await setup(browser, { intake: accepted });
  for (const path of ['/', '/free-scan', '/businesses', '/individuals', '/lp/local-business']) {
    await page.goto(PROD + path);
    const found = await page.evaluate(() => document.querySelectorAll('input[name="quick_path"], input[name="audit_path"]').length);
    assert(found === 0, `selector visible on ${path}`);
  }
  await page.goto(PROD + '/free-scan');
  await fillAndSubmit(page, { name: 'Jordan Lee' });
  await page.waitForURL(PROD + '/thank-you', { timeout: 5000 });
  assert(/^Audit path: Personal$/m.test(log.intake[0].body.specific_issue), 'personal audit path missing from the notes: ' + JSON.stringify(log.intake[0].body.specific_issue));
});

await test('Common names: matching help opens, asks once for a detail, then submits the same payload', async (browser) => {
  const { page, log } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/free-scan');
  await choosePathIfNeeded(page, 'personal');
  await page.fill('#scanSubject', 'Maria Garcia');
  await page.fill('#scanEmail', 'test@example.com');
  await page.click('[data-next]');
  await page.waitForSelector('#scanCity', { state: 'visible' });
  assert(await page.isVisible('#scanCommonName') && /common name/.test(await page.textContent('#scanCommonName')), 'common-name notice not shown');
  assert(await page.evaluate(() => document.getElementById('scanMatchHelp').open), 'matching help did not open');
  await page.fill('#scanCity', 'Miami');
  await page.fill('#scanRegion', 'FL');
  await page.selectOption('#scanAge', '35-44');
  await page.check('input[name="search_consent"]');
  await page.waitForTimeout(80);
  await page.click('#deliveryForm [type="submit"]');
  await page.waitForTimeout(300);
  assert(log.intake.length === 0, 'submitted without asking for a detail');
  assert(await page.evaluate(() => document.getElementById('scanCommonName').classList.contains('is-urgent')), 'no prompt on first submit');
  assert(await page.evaluate(() => document.activeElement && document.activeElement.id === 'scanWebsite'), 'workplace field not focused');
  await page.click('#deliveryForm [type="submit"]');
  await page.waitForURL(PROD + '/thank-you', { timeout: 5000 });
  assert(log.intake.length === 1, `expected 1 intake call, got ${log.intake.length}`);
  const body = log.intake[0].body;
  assert(JSON.stringify(body.businesses) === '[]' && body.handles.length === 0 && body.website_domain === '' && body.specific_issue === 'Audit path: Personal', 'payload changed: ' + JSON.stringify(body).slice(0, 200));
});

await test('Common names: a workplace answer goes in the existing notes line; uncommon and business names are not prompted', async (browser) => {
  const { page, log } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/free-scan');
  await choosePathIfNeeded(page, 'personal');
  await page.fill('#scanSubject', 'Jordan Avery');
  await page.fill('#scanEmail', 'test@example.com');
  await page.click('[data-next]');
  await page.waitForSelector('#scanCity', { state: 'visible' });
  assert(!(await page.isVisible('#scanCommonName')), 'notice shown for an uncommon name');
  await page.click('[data-back]');
  await page.fill('#scanSubject', 'David Smith');
  await page.click('[data-next]');
  await page.waitForSelector('#scanCity', { state: 'visible' });
  await page.fill('#scanCity', 'Miami');
  await page.fill('#scanRegion', 'FL');
  await page.selectOption('#scanAge', '35-44');
  await page.fill('#scanWebsite', 'Brightwell Studio');
  await page.check('input[name="search_consent"]');
  await page.waitForTimeout(80);
  await page.click('#deliveryForm [type="submit"]');
  await page.waitForURL(PROD + '/thank-you', { timeout: 5000 });
  assert(log.intake.length === 1 && log.intake[0].body.specific_issue === 'Website or business: Brightwell Studio\nAudit path: Personal', 'workplace not in notes: ' + JSON.stringify(log.intake[0].body.specific_issue));
  const biz = await setup(browser, { intake: accepted });
  await biz.page.goto(PROD + '/free-scan?path=business');
  await biz.page.fill('#scanSubject', 'Smith Roofing');
  await biz.page.fill('#scanEmail', 'test@example.com');
  await biz.page.click('[data-next]');
  await biz.page.waitForSelector('#scanCity', { state: 'visible' });
  assert(!(await biz.page.isVisible('#scanCommonName')), 'business audit got the common-name notice');
  assert(/Business website/.test(await biz.page.textContent('#scanWebsiteLabel')), 'business label not set');
});

await test('sendIdentityFields (on): handles, businesses and website_domain are filled from the form', async (browser) => {
  const { page, log } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/free-scan');
  await page.evaluate(() => { window.PMB_CONFIG.sendIdentityFields = true; });
  await choosePathIfNeeded(page, 'personal');
  await page.fill('#scanSubject', 'Jordan Avery');
  await page.fill('#scanEmail', 'test@example.com');
  await page.click('[data-next]');
  await page.waitForSelector('#scanCity', { state: 'visible' });
  await page.fill('#scanCity', 'Tampa');
  await page.fill('#scanRegion', 'FL');
  await page.selectOption('#scanAge', '35-44');
  await page.fill('#scanSocial', 'https://www.instagram.com/jordan.avery/ and @brightwellstudio');
  await page.evaluate(() => { document.querySelector('.match-help').open = true; });
  await page.fill('#scanWebsite', 'Brightwell Studio');
  await page.check('input[name="search_consent"]');
  await page.waitForTimeout(80);
  await page.click('#deliveryForm [type="submit"]');
  await page.waitForURL(PROD + '/thank-you', { timeout: 5000 });
  const body = log.intake[0].body;
  assert(JSON.stringify(body.handles) === JSON.stringify(['jordan.avery', 'brightwellstudio']), 'handles: ' + JSON.stringify(body.handles) + ' body: ' + JSON.stringify({ social: body.social_profile, notes: body.specific_issue, keys: Object.keys(body).length }));
  assert(JSON.stringify(body.businesses) === JSON.stringify(['Brightwell Studio']) && body.website_domain === '', 'businesses/website: ' + JSON.stringify([body.businesses, body.website_domain]));
});

await test('/businesses sets business context for hints only (no API change)', async (browser) => {
  const { page, log } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/businesses');
  await page.fill('#scanBusinesses', 'Sunrise Bakery');
  await page.click('.hero form[data-quick-scan] button[type="submit"]');
  await page.waitForSelector('#scanDialog[open]');
  await page.fill('#scanEmail', 'test@example.com');
  await page.click('[data-next]');
  await page.waitForSelector('#scanCity', { state: 'visible' });
  assert(/person requesting this audit/.test(await page.textContent('#scanAgeHint')), 'business age hint not shown');
  assert(log.intake.length === 0, 'intake called early');
});

await test('Contractors lander: presence audit copy, same endpoint and payload shape', async (browser) => {
  const { page, log } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/lp/contractors');
  assert(/Homeowners search before they call/.test(await page.textContent('h1')), 'lander H1 missing');
  await page.fill('#scan-contractors', 'Coastal Roofing');
  await page.click('.hero form[data-quick-scan] button[type="submit"]');
  await page.waitForSelector('#scanDialog[open]');
  assert(await page.textContent('#scanTitle') === 'Start your free presence audit.', 'presence title missing');
  await fillAndSubmit(page, {});
  await page.waitForURL(PROD + '/thank-you', { timeout: 5000 });
  assert(log.intake[0].path === '/public/free-scan' && Object.keys(log.intake[0].body).length === 19, 'contract changed');
  assert(log.intake[0].body.specific_issue.startsWith('Presence scan:'), 'presence note missing');
});

await test('Homepage comparison module: service-focus categories, ready rows only, seven sections, CTA opens the audit', async (browser) => {
  const { page } = await setup(browser, { intake: accepted });
  await page.addInitScript('window.PMB_DEBUG_EVENTS = []');
  await page.goto(PROD + '/');
  const info = await page.evaluate(() => {
    const box = document.querySelector('.home-compare');
    return box && {
      title: box.querySelector('h2')?.textContent.trim(),
      heads: [...box.querySelectorAll('thead th b')].map((b) => b.textContent.trim()),
      rows: [...box.querySelectorAll('tbody th')].map((th) => th.textContent.trim()),
      text: box.textContent,
      sections: document.querySelectorAll('main > section').length,
      afterHowItWorks: !!document.querySelector('#how-it-works')?.closest('section')?.nextElementSibling?.querySelector('.home-compare'),
    };
  });
  assert(info, 'comparison module missing');
  assert(info.title === 'More than reputation management.', 'headline: ' + info.title);
  assert(JSON.stringify(info.heads) === JSON.stringify(['ProtectMyBrand', 'Traditional ORM focus', 'Local SEO focus']), 'columns: ' + info.heads.join(', '));
  assert(info.rows.length === 5 && !info.rows.includes('AI search intelligence'), 'unready AI row shown or rows wrong: ' + info.rows.join(' | '));
  assert(!/\bPlanned\b/.test(info.text), 'Planned shown');
  // Seven since 9 Dec 2026: "What a bad search costs you" sits under the hero.
  assert(info.sections === 7 && info.afterHowItWorks, 'module must sit in the section after How it works, seven sections total');
  await page.click('.hc-cta [data-scan-trigger]');
  await page.waitForSelector('#scanDialog[open]');
  const tracked = await page.evaluate(() => (window.PMB_DEBUG_EVENTS || []).map((e) => e[0]));
  assert(tracked.includes('compare_cta_click') && tracked.includes('start_scan'), 'CTA tracking missing: ' + tracked.join(','));
});

await test('/compare: verified providers only (BrandYourself left off), every claim footnoted to a dated source', async (browser) => {
  const { page } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/compare');
  const info = await page.evaluate(() => ({
    title: document.title,
    feature: document.querySelector('.cmp-feature h2')?.textContent.trim(),
    providers: [...document.querySelectorAll('.cmp-table tbody th .cmp-name')].map((el) => el.textContent.trim()),
    claims: document.querySelectorAll('.cmp-table td, .cmp-feature dd').length,
    markers: [...document.querySelectorAll('.cmp-table td sup a, .cmp-feature dd sup a')].map((a) => a.getAttribute('href')),
    notesOk: [...document.querySelectorAll('.cmp-sources li')].every((li) => li.querySelector('a[href^="https://"]') && /verified \d{1,2} \w+ \d{4}/.test(li.textContent)),
    pmbPrice: document.querySelector('.cmp-feature .cmp-price')?.textContent.replace(/\s+/g, ' ').trim() || '',
    text: document.body.textContent,
  }));
  assert(info.title === 'Compare reputation intelligence services | ProtectMyBrand', 'title: ' + info.title);
  assert(info.feature === 'ProtectMyBrand', 'featured PMB card missing');
  assert(JSON.stringify(info.providers) === JSON.stringify(['Reputation Pros', 'Reputation X', 'ReputationDefender', 'NetReputation', 'BrightLocal', 'Reputation.com']), 'providers: ' + info.providers.join(', '));
  assert(!/BrandYourself/.test(info.text), 'BrandYourself should be left off');
  assert(info.claims === info.markers.length && info.notesOk, 'a claim lacks a dated source note');
  for (const href of new Set(info.markers)) assert(await page.locator(href).count() === 1, 'dangling note ' + href);
  assert(/\$497/.test(info.pmbPrice) && /month|\/mo/.test(info.pmbPrice), 'PMB intro price missing: ' + info.pmbPrice);
  await page.goto(PROD + '/');
  assert(await page.locator('footer a[href="/compare"]').count() === 1, 'footer link to /compare missing');
  assert(await page.locator('footer a[href="/pricing"]').count() === 1, 'footer link to /pricing missing');
});

await test('/local: two local offers with price and inclusions, how it works, FAQ, the free visibility check form, Service + Offer schema; linked from home, footer and pricing', async (browser) => {
  const { page } = await setup(browser, { intake: accepted });
  const res = await page.goto(PROD + '/local');
  assert(res.status() === 200, '/local missing (' + res.status() + ')');
  const info = await page.evaluate(() => ({
    h1: document.querySelector('h1')?.textContent.trim(),
    cards: [...document.querySelectorAll('.local-offer')].map((c) => c.textContent.replace(/\s+/g, ' ')),
    steps: document.querySelectorAll('.local-steps .step').length,
    faq: [...document.querySelectorAll('.faq summary')].map((s) => s.textContent.trim()),
    form: ['name', 'business', 'link', 'email', 'phone'].every((n) => document.querySelector(`[data-visibility-form] [name="${n}"]`)),
    phoneOptional: !document.querySelector('[data-visibility-form] [name="phone"]')?.required,
    services: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent)).filter((j) => j['@type'] === 'Service'),
    text: document.body.innerText,
  }));
  assert(info.h1 === 'Get found on Google and AI search.', 'hero: ' + info.h1);
  assert(info.cards.length === 2 && /Get Found on Google \+ AI/.test(info.cards[0]) && /\$649/.test(info.cards[0]) && /one-time/.test(info.cards[0]) && /OAI-SearchBot/.test(info.cards[0]) && /OpenAI Business Hub/.test(info.cards[0]), 'offer 1: ' + info.cards[0]);
  assert(/Review & Reputation Management/.test(info.cards[1]) && /\$299/.test(info.cards[1]) && /within 48 hours/.test(info.cards[1]) && /\$497/.test(info.cards[1]), 'offer 2: ' + info.cards[1]);
  assert(info.steps === 3 && info.form && info.phoneOptional, 'steps or form wrong');
  for (const q of ['Do you guarantee rankings or ChatGPT placement?', 'Can you remove bad reviews?', 'Do you write fake reviews?', 'Is there a contract for review management?']) assert(info.faq.includes(q), 'FAQ missing: ' + q);
  assert(info.services.length === 2 && info.services.every((s) => s.offers && s.offers['@type'] === 'Offer' && typeof s.offers.price === 'number' && s.offers.priceCurrency === 'USD' && s.provider), 'schema: ' + JSON.stringify(info.services));
  assert(!/guaranteed (ranking|placement|removal)|act now|free to claim|OpenAI charges/i.test(info.text), 'banned claim on /local');
  await page.goto(PROD + '/');
  assert(await page.locator('a.local-band[href="/local"]').count() === 1, 'homepage band to /local missing');
  assert(await page.locator('footer a[href="/local"]').count() === 1, 'footer link to /local missing');
  await page.goto(PROD + '/pricing');
  assert(await page.locator('#price-local').count() === 1, 'Local Business section missing on /pricing');
});

await test('/pricing: approved ladder (monthly since 2 Dec 2026: intro $497 no setup, Core $2,500, Private by application, Owner + Business from $4,497) and a service guide; unreleased offers never shown', async (browser) => {
  const { page } = await setup(browser, { intake: accepted });
  const res = await page.goto(PROD + '/pricing');
  assert(res.status() === 200, 'pricing page missing (' + res.status() + ')');
  const info = await page.evaluate(() => ({
    plans: [...document.querySelectorAll('.plan-card h3, .plan-apply h3')].map((h) => h.textContent.trim()),
    intro: document.querySelector('.plan-card--intro')?.textContent.replace(/\s+/g, ' ') || '',
    core: [...document.querySelectorAll('.plan-card')].find((c) => c.querySelector('h3')?.textContent.trim() === 'Repair Core')?.querySelector('.plan-card-price')?.textContent.replace(/\s+/g, ' ').trim() || '',
    terms: [...document.querySelectorAll('.plan-card')].every((c) => c.querySelectorAll('.plan-card-terms li').length === 3 && c.querySelector('.plan-card-setup')?.textContent.trim()),
    text: document.body.textContent,
  }));
  assert(JSON.stringify(info.plans) === JSON.stringify(['Get Found on Google + AI', 'Review & Reputation Management', 'Repair Intro', 'Repair Core', 'Repair Plus', 'Repair Intensive', 'Repair Private', 'Build Starter', 'Build Pro', 'Build Authority', 'Protect Managed', 'Protect Plus', 'Protect Executive', 'Owner + Business', 'Crisis']), 'plans: ' + info.plans.join(', '));
  assert(/\$497/.test(info.intro) && /\/mo/.test(info.intro) && /No setup fee/.test(info.intro), 'intro plan wrong: ' + info.intro);
  assert(info.core === '$2,500/mo', 'Repair Core should be $2,500/mo: ' + info.core);
  const priv = await page.evaluate(() => {
    const card = document.querySelector('.plan-apply');
    const cta = card?.querySelector('a[data-track="private_apply_click"]');
    return { text: card?.textContent.replace(/\s+/g, ' ') || '', href: cta?.getAttribute('href') || '', checkout: !!card?.querySelector('[data-track="checkout_click"]') };
  });
  assert(/Repair Private/.test(priv.text) && /\$7,500–\$25,000 one-time setup/.test(priv.text) && /monthly fee, set by the severity/.test(priv.text) && /By application/.test(priv.text) && /Consult call/.test(priv.text), 'Repair Private card wrong: ' + priv.text);
  const owner = await page.evaluate(() => [...document.querySelectorAll('.plan-card')].find((c) => c.querySelector('h3')?.textContent.trim() === 'Owner + Business')?.textContent.replace(/\s+/g, ' ') || '');
  assert(/From \$4,497/.test(owner) && /\/mo/.test(owner) && /No setup fee/.test(owner) && /two names/.test(owner), 'Owner + Business card wrong: ' + owner);
  assert(await page.locator('.price-pick').count() === 6, 'which-one-do-you-need guide should list 6 services (Local Business first)');
  assert(priv.href === 'https://calendly.com/pmb-protectmybrand/protect-my-brand-crisis-call' || /^mailto:[^?]+\?subject=Repair%20Private%20application&body=/.test(priv.href), 'apply link should open the booking page (or, without one, an application email): ' + priv.href);
  assert(!priv.checkout, 'application-only plan must not show a checkout button');
  assert(!info.text.includes('$2,250'), 'old $2,250 Core price still shown');
  assert(info.terms, 'a plan is missing setup, billing, minimum term or cancellation');
  for (const held of ['Private Client', 'Enterprise', 'Protect Digital']) assert(!info.text.includes(held), 'unreleased offer shown: ' + held);
  for (const price of [/\$49(?![\d,])/, /\$99(?![\d,])/, /\$199(?![\d,])/]) assert(!price.test(info.text), 'future software price shown: ' + price);
  await page.goto(PROD + '/services/reputation-repair');
  assert(await page.locator('#pricing .plan-row--intro').count() === 1, 'repair page intro plan missing');
  assert(await page.locator('#pricing a[data-track="private_apply_click"]').count() === 1, 'repair page apply link missing');
});

await test('Old link /?access=scan opens the scan form', async (browser) => {
  const { page } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/?access=scan');
  await page.waitForSelector('#scanDialog[open]');
});

await test('No-JS hero fallback (?name=) never leaves the name in the URL', async (browser) => {
  const { page } = await setup(browser, { intake: accepted });
  await page.goto(PROD + '/free-scan?name=Alex%20Rivera');
  await page.waitForFunction(() => !location.search.includes('name='));
  assert(await page.inputValue('#scanSubject') === 'Alex Rivera', 'prefill lost');
});

await test('Staging host: staging API, tags never load, no conversions', async (browser) => {
  const { page, log } = await setup(browser, { host: STAGING, intake: accepted });
  await page.goto(STAGING + '/free-scan');
  await fillAndSubmit(page, { name: 'Jordan Lee' });
  await page.waitForURL(STAGING + '/thank-you', { timeout: 5000 });
  assert(log.intake[0].origin === STAGING_API, 'staging posted to the wrong API: ' + log.intake[0].origin);
  assert(log.tagLoads.length === 0, 'tags loaded on staging: ' + log.tagLoads.join(', '));
  assert(conversions(await events(page)).length === 0 && leads(await events(page)).length === 0, 'conversion fired on staging');
});

await test('Preview host: no intake call, honest preview-only message', async (browser) => {
  const { page, log } = await setup(browser, { host: PREVIEW, intake: accepted });
  await page.goto(PREVIEW + '/free-scan');
  await fillAndSubmit(page, { name: 'Jordan Lee' });
  await page.waitForSelector('[data-status-error]:not([hidden])');
  assert(/Preview only/.test(await page.textContent('[data-error-title]')), 'preview message missing');
  assert(log.intake.length === 0 && log.tagLoads.length === 0 && log.lead.length === 0, 'preview host made live calls');
});

await test('Production: Google tag, Tag Manager and ChatGPT pixel load on every public page; consent decline blocks the pixel', async (browser) => {
  const { page, log } = await setup(browser, { intake: accepted });
  for (const path of ['/', '/services/build-visibility', '/compare', '/lp/creators']) {
    log.tagLoads.length = 0;
    await page.goto(PROD + path);
    await page.waitForTimeout(150);
    assert(log.tagLoads.some((u) => u.includes('gtag/js?id=AW-16453829164')), `Google tag missing on ${path}`);
    assert(log.tagLoads.some((u) => u.includes('oaiq.min.js')), `ChatGPT pixel missing on ${path}`);
    assert(log.tagLoads.some((u) => u.includes('gtm.js?id=GTM-5M8495GH')), `Tag Manager missing on ${path}`);
  }
  // GTM starts after the consent defaults, so its tags follow the visitor's choice.
  const order = await page.evaluate(() => window.dataLayer.map((x) => (x && x.event) || (x && x[0] === 'consent' ? 'consent-' + x[1] : '')).filter(Boolean));
  assert(order.indexOf('consent-default') > -1 && order.indexOf('consent-default') < order.indexOf('gtm.js'), 'GTM started before the consent defaults: ' + order.join(','));
  const declined = await setup(browser, { intake: accepted, consent: 'denied' });
  await declined.page.goto(PROD + '/');
  await declined.page.waitForTimeout(150);
  assert(!declined.log.tagLoads.some((u) => u.includes('oaiq')), 'pixel loaded after Decline');
  const ev = await events(declined.page);
  assert(ev.some((e) => e[1] === 'consent' && e[2] === 'default' && e[3].ad_storage === 'denied'), 'consent default not denied after Decline');
});

await test('After payment: /welcome names the plan and records the sale once (value includes the setup fee); unknown plans record nothing', async (browser) => {
  const purchases = (page) => page.evaluate(() => window.PMB_DEBUG_EVENTS.filter((e) => e[0] === 'purchase_complete').map((e) => e[1]));
  const s = await setup(browser, { intake: accepted });
  await s.page.addInitScript('window.PMB_DEBUG_EVENTS = []');
  await s.page.goto(PROD + '/welcome?plan=build-pro');
  await s.page.waitForTimeout(300);
  assert(await s.page.textContent('#welcomeHeadline') === 'You’re in: Build Pro.', 'plan not named');
  const first = await purchases(s.page);
  assert(first.length === 1 && first[0].value === 1997 && first[0].currency === 'USD' && first[0].plan === 'build-pro', 'sale not recorded once: ' + JSON.stringify(first));
  await s.page.reload();
  await s.page.waitForTimeout(300);
  assert((await purchases(s.page)).length === 0, 'a reload counted the sale again');
  const odd = await setup(browser, { intake: accepted });
  await odd.page.addInitScript('window.PMB_DEBUG_EVENTS = []');
  await odd.page.goto(PROD + '/welcome?plan=free-money');
  await odd.page.waitForTimeout(300);
  assert(await odd.page.textContent('#welcomeHeadline') === 'Your plan is active.' && (await purchases(odd.page)).length === 0, 'unknown plan was recorded');
  assert(!s.errors.length && !odd.errors.length, 'page errors: ' + s.errors.concat(odd.errors).join('; '));
  const robots = await s.page.getAttribute('meta[name="robots"]', 'content');
  assert(/noindex/.test(robots || ''), 'welcome page is indexable');
});

await test('Thank-you: "Which one is you?" shows the private answer link while people wait, then thanks them once answered', async (browser) => {
  const link = PROD + '/api/identity?t=abc.def';
  const s = await setup(browser, { intake: accepted, pending: (n) => (n === 1 ? { status: 'none' } : n === 2 ? { status: 'asked', url: link } : { status: 'answered' }) });
  await s.page.clock.install();
  await s.page.addInitScript(() => {
    sessionStorage.setItem('pmbScan', JSON.stringify({ submissionId: 'sub-1234-abcd', scanSessionToken: 'scan-token-123456', email: 'test@example.com' }));
    sessionStorage.setItem('pmbThankYouStartedAt', String(Date.now()));
  });
  await s.page.goto(PROD + '/thank-you');
  assert(await s.page.isHidden('#tyAsk'), 'question shown before the scanner asked');
  await s.page.clock.runFor(4500);
  await s.page.waitForTimeout(200);
  assert(s.log.pending.length === 1 && s.log.pending[0].submission_id === 'sub-1234-abcd' && s.log.pending[0].scan_session_token === 'scan-token-123456', 'check not sent with the audit id and token: ' + JSON.stringify(s.log.pending));
  assert(await s.page.isHidden('#tyAsk'), 'question shown for status none');
  await s.page.clock.runFor(8500);
  await s.page.waitForSelector('#tyAsk:not([hidden])', { timeout: 3000 });
  assert(await s.page.getAttribute('#tyAskLink', 'href') === link, 'answer link wrong');
  assert(await s.page.getAttribute('#tyAskLink', 'target') === '_blank', 'answer link should open beside the timer');
  await s.page.clock.runFor(10500);
  await s.page.waitForSelector('#tyAsk.is-done', { timeout: 3000 });
  assert(await s.page.isHidden('#tyAskLink') && /finishing your report/i.test(await s.page.textContent('#tyAskTitle')), 'answered state wrong');
  const count = s.log.pending.length;
  await s.page.clock.runFor(60000);
  await s.page.waitForTimeout(200);
  assert(s.log.pending.length === count, 'kept checking after the answer');
  const none = await setup(browser, { intake: accepted });
  await none.page.clock.install();
  await none.page.goto(PROD + '/thank-you');
  await none.page.clock.runFor(30000);
  assert(none.log.pending.length === 0, 'checked without an audit id and token');
  assert(!s.errors.length && !none.errors.length, 'page errors: ' + s.errors.concat(none.errors).join('; '));
});

const failed = results.filter(([, ok]) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
