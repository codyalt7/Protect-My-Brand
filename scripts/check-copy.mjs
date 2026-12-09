// Brief compliance checks over the built site (dist/). Run after `npm run build`.
// Fails (exit 1) on any violation so it can gate CI or a deploy.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
// Drafts preview build (PMB_SHOW_DRAFTS=1): placeholders are expected there.
const DRAFTS = process.env.PMB_SHOW_DRAFTS === '1';
const TAGLINE = 'Protect My Brand: your name, fixed and built in Google and AI search.';
const PROMISE = 'Free scan. No sales call required. If we do not find a real problem, we will tell you.';
const FORBIDDEN = ['delve', 'transformative', 'tap into', 'harness', 'unlock', 'synergy', 'elevate', 'game-changer', 'game changer',
  'leverage', 'supercharge', 'navigate', 'realm', 'landscape', 'testament to', 'dive in', 'embark', 'foster', 'robust', 'seamless'];
// Over-claims and fear copy the brief bans (§7). Matched case-insensitively against visible text + metadata.
const BANNED_PHRASES = ['we bury', 'bury it', 'we will get it taken down', 'we control google', 'say what you want', 'last chance',
  'act now', 'countdown', 'complaint found', 'guaranteed removal', 'guaranteed ranking', 'as seen in', '#1', 'number one'];
// Suggested prices (brief §12) must not appear until Cody confirms.
// ($7,500/mo alone is Reputation Pros' published Elite price, so PMB's suggestion is matched as 'From $7,500/mo'.)
const SUGGESTED = ['$2,500', '$3,750', '$5,625', '$7,500–$25,000', '$25,000', '$497', '$997', '$1,497', '$1,500', '$3,500', '$1,997', '$49/mo', '$99/mo', '$199/mo', '$2,500+', '$6,000', 'Managed from $599'];

const site = readFileSync(new URL('../src/config/site.ts', import.meta.url), 'utf8');
const showPrices = /showPrices:\s*true/.test(site);
const showCrisisSetup = /showCrisisSetup:\s*true/.test(site);
const publishCompare = /publishCompare:\s*true/.test(site);
const HERO = 'Be Found. Be Trusted. Be Protected.';
const CTA = 'Get My Free Audit';

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const visibleText = (html) => html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&#39;|&rsquo;|’/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ');
const meta = (html, attr, name) => {
  const re = new RegExp(`<meta[^>]+${attr}="${name}"[^>]+content="([^"]*)"`, 'i');
  const m = html.match(re);
  return m ? m[1].replace(/&amp;/g, '&').replace(/&#39;/g, "'") : null;
};

const problems = [];
const titles = new Map();
const files = walk(DIST).filter((f) => f.endsWith('.html'));
if (!files.length) { console.error('No HTML in dist/. Run npm run build first.'); process.exit(1); }

for (const file of files) {
  const rel = '/' + relative(DIST, file).replace(/\.html$/, '').replace(/^index$/, '');
  const html = readFileSync(file, 'utf8');
  const text = visibleText(html);
  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  const description = meta(html, 'name', 'description') || '';
  // The sample report preview (ReportPreview.astro, <figure class="rp">) shows fictional search
  // results: rank labels like "#1" and business names aren't our marketing voice, so the word
  // lists below skip it. Everything else (placeholders, prices, offers) still checks it.
  const voiceText = visibleText(html.replace(/<figure class="rp"[\s\S]*?<\/figure>/g, ''));
  const searchable = `${voiceText} ${title} ${description} ${meta(html, 'property', 'og:title') || ''} ${meta(html, 'property', 'og:description') || ''}`.toLowerCase();
  const noindex = /<meta name="robots" content="noindex/.test(html);
  const fail = (msg) => problems.push(`${rel}: ${msg}`);

  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (h1s !== 1) fail(`expected 1 <h1>, found ${h1s}`);
  if (!/<html lang="en"/.test(html)) fail('missing lang="en"');
  if (!title) fail('missing <title>');
  if (!description) fail('missing meta description');
  if (description.length > 160) fail(`description is ${description.length} chars (max 160)`);
  if (!noindex) {
    if (!/<link rel="canonical" href="https:\/\/www\.protectmybrand\.com/.test(html)) fail('missing canonical');
    if (titles.has(title)) fail(`duplicate title with ${titles.get(title)}`);
    titles.set(title, rel);
    if (!meta(html, 'property', 'og:title') || !meta(html, 'name', 'twitter:image')) fail('missing OG/Twitter tags');
  }

  for (const word of FORBIDDEN) {
    if (new RegExp(`\\b${word.replace(/[-\s]/g, '[-\\s]')}`, 'i').test(searchable)) fail(`forbidden word "${word}"`);
  }
  for (const phrase of BANNED_PHRASES) if (searchable.includes(phrase)) fail(`banned phrase "${phrase}"`);
  if (!showPrices) for (const price of SUGGESTED) if (text.includes(price)) fail(`unapproved suggested price "${price}" is visible`);
  if (/\[PLACEHOLDER/i.test(text)) fail('a [PLACEHOLDER] is visible on the page');
  // Priced but unreleased offers (release gate not met) and future software tiers never appear publicly.
  for (const held of ['Private Client', 'Family Office', 'Enterprise Intelligence', 'Enterprise Managed', 'Enterprise Strategic', 'Protect Digital', 'Protect Personal', 'Protect Business', '$2,500+', '$20,000+']) {
    if (text.includes(held)) fail(`unreleased offer or price visible: "${held}"`);
  }
  if (/guarantee/i.test(text)) {
    // A guarantee may only appear on a page that also shows its terms (Guarantee.astro or the
    // lander's terms box mark them with data-guarantee-terms). Otherwise only negations pass.
    const termsShown = /data-guarantee-terms/.test(html);
    const hits = text.match(/[^.]{0,80}guarantee[^.]{0,40}/gi) || [];
    // Negations pass wherever they sit: "we never guarantee", "Do you guarantee ...? No", "removal isn't guaranteed".
    if (!termsShown) for (const hit of hits) if (!/\b(not|never|no|nobody|cannot)\b|n['’]t\b/i.test(hit)) fail(`guarantee without its terms on the page: "${hit.trim()}"`);
  }
  // Placeholder numbers from src/data/claims.ts ([90], [XX]%) never ship on the live site.
  if (!DRAFTS && /\[[\dX][\dX,.+]*\]/.test(text + ' ' + (meta(html, 'name', 'description') || ''))) fail('a claims placeholder like [90] or [XX] is visible: fill src/data/claims.ts before CLAIMS_LIVE');

  if (/get my free scan/i.test(text)) fail('old CTA "Get my free scan" still visible (master brief: Get My Free Audit)');
  if (!showCrisisSetup && rel === '/services/crisis-response' && /\$10,000|\$30,000/.test(text)) fail('Crisis setup price shown before approval');
  if (rel === '/compare' && !publishCompare && !noindex) fail('/compare must stay noindex until competitor prices are re-verified');
  if (rel === '/' ) {
    if (title !== TAGLINE) fail('Home <title> must be the locked tagline');
    if (meta(html, 'property', 'og:title') !== TAGLINE) fail('Home og:title must be the locked tagline');
    // The triad stays above the headline; the H1 itself leads with what a bad search costs (9 Dec 2026).
    if (!text.includes(HERO)) fail('Home hero triad missing');
    if (!text.includes('Free Digital Presence & Reputation Audit')) fail('audit heading missing on Home');
    if (!text.includes(CTA)) fail('Get My Free Audit CTA missing on Home');
    if (!text.includes(PROMISE)) fail('free-scan promise missing on Home');
    if (!text.includes('Find out what the world sees when it searches for you.')) fail('final CTA line missing on Home');
    const sections = (html.match(/<main[\s\S]*<\/main>/) || [''])[0].match(/<section[\s>]/g) || [];
    // 7 since 9 Dec 2026 (Cody: "sell fear way more on the main page"): the brief's six, plus
    // "What a bad search costs you" under the hero.
    if (sections.length !== 7) fail(`Home must have exactly 7 sections, found ${sections.length}`);
  }
  if ((rel === '/free-scan' || rel.startsWith('/lp/')) && !text.includes(PROMISE)) fail('free-scan promise missing');
  if (!noindex && !rel.startsWith('/lp/') && !text.includes(TAGLINE)) fail('locked tagline missing from footer');
}

// Sitemap must not list noindex pages.
const sitemap = existsSync(join(DIST, 'sitemap.xml')) ? readFileSync(join(DIST, 'sitemap.xml'), 'utf8') : '';
if (!sitemap) problems.push('sitemap.xml missing');
if (/thank-you|404/.test(sitemap)) problems.push('sitemap lists thank-you or 404');
if (!publishCompare && /\/compare/.test(sitemap)) problems.push('sitemap lists /compare before it is published');
// AI checks, impersonation checks, scoring, combined audits, Private Client and
// Enterprise are roadmap items (Competitive Strategy Update): never live pages.
for (const route of ['enterprise.html', 'private-client.html']) {
  if (existsSync(join(DIST, route))) problems.push(`${route} exists; it needs approved, validated scope first`);
}
const auditSelector = /auditPathSelector:\s*true/.test(site);
const home = existsSync(join(DIST, 'index.html')) ? readFileSync(join(DIST, 'index.html'), 'utf8') : '';
if (!auditSelector && /name="(quick_path|audit_path)"/.test(home)) problems.push('personal/business selector is visible before backend approval');
if (/reputation score/i.test(visibleText(home))) problems.push('Home mentions a reputation score (not approved for launch)');
// Homepage comparison module (Comparison & Pricing Handoff §01): service-focus categories.
const SUPERIOR = /\b(best|#1|number one|only firm|only company|better than|cheaper than|faster than|guaranteed)\b/i;
const hc = (home.match(/<div class="home-compare"[\s\S]*?<div class="hc-cta"[\s\S]*?<\/div>\s*<\/div>/) || [''])[0];
if (hc) {
  const t = visibleText(hc);
  if (!t.includes('More than reputation management.')) problems.push('home comparison headline missing');
  for (const col of ['ProtectMyBrand', 'Traditional ORM focus', 'Local SEO focus']) if (!t.includes(col)) problems.push(`home comparison column missing: ${col}`);
  if (/\bPlanned\b|\bUnknown\b/.test(t)) problems.push('home comparison shows an unready row (Planned/Unknown)');
  if (!t.includes(CTA) || !t.includes(PROMISE)) problems.push('home comparison CTA or promise missing');
  if (SUPERIOR.test(t)) problems.push('home comparison contains a superiority claim');
}
// /compare: every published claim carries a source link and a verified date; no unverified figures.
const cmp = existsSync(join(DIST, 'compare.html')) ? readFileSync(join(DIST, 'compare.html'), 'utf8') : '';
if (cmp) {
  const t = visibleText(cmp);
  // Every claim (table cell or featured value) carries a numbered note; every note resolves to a dated source.
  const claims = (cmp.match(/<td data-label=/g) || []).length + (cmp.match(/<dd>/g) || []).length;
  const markers = [...cmp.matchAll(/href="#src-(\d+)"/g)].map((m) => m[1]);
  if (claims !== markers.length) problems.push(`/compare: ${claims - markers.length} claims without a source note`);
  for (const n of new Set(markers)) {
    const li = (cmp.match(new RegExp(`<li id="src-${n}">([\\s\\S]*?)</li>`)) || [])[1] || '';
    if (!/href="https:\/\//.test(li) || !/verified \d{1,2} \w+ \d{4}/.test(visibleText(li))) problems.push(`/compare: source note ${n} lacks a link or verification date`);
  }
  if (/Managed from \$599/.test(t)) problems.push('/compare shows an unverified BrandYourself price');
  if (SUPERIOR.test(t.replace(/No provider can promise/g, ''))) problems.push('/compare contains a superiority claim');
}
// /pricing exists only when plans are approved, and then the legacy redirect must be gone.
const vercel = readFileSync(new URL('../vercel.json', import.meta.url), 'utf8');
const pricingRedirect = /"source":\s*"\/pricing"/.test(vercel);
if (existsSync(join(DIST, 'pricing.html'))) {
  if (!showPrices) problems.push('pricing.html exists while prices are switched off');
  if (pricingRedirect) problems.push('pricing page is approved but vercel.json still redirects /pricing; remove the /pricing and /pricing.html redirects');
}
for (const required of ['robots.txt', 'llms.txt', 'og.png', 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png']) {
  if (!existsSync(join(DIST, required))) problems.push(`${required} missing`);
}

if (problems.length) {
  console.error(`Copy check failed (${problems.length}):\n- ` + problems.join('\n- '));
  process.exit(1);
}
console.log(`Copy check passed: ${files.length} pages. Prices shown: ${showPrices}.`);
