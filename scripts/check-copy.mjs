// Brief compliance checks over the built site (dist/). Run after `npm run build`.
// Fails (exit 1) on any violation so it can gate CI or a deploy.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const TAGLINE = 'Protect My Brand: your name, fixed and built in Google and AI search.';
const PROMISE = 'Free scan. No sales call required. If we do not find a real problem, we will tell you.';
const FORBIDDEN = ['delve', 'transformative', 'tap into', 'harness', 'unlock', 'synergy', 'elevate', 'game-changer', 'game changer',
  'leverage', 'supercharge', 'navigate', 'realm', 'landscape', 'testament to', 'dive in', 'embark', 'foster', 'robust', 'seamless'];
// Over-claims and fear copy the brief bans (§7). Matched case-insensitively against visible text + metadata.
const BANNED_PHRASES = ['we bury', 'bury it', 'we will get it taken down', 'we control google', 'say what you want', 'last chance',
  'act now', 'countdown', 'complaint found', 'guaranteed removal', 'guaranteed ranking', 'as seen in', '#1', 'number one',
  '$498'];
// Suggested prices (brief §12) must not appear until Cody confirms.
// ($7,500/mo alone is Reputation Pros' published Elite price, so PMB's suggestion is matched as 'From $7,500/mo'.)
const SUGGESTED = ['$2,250', '$3,750', '$5,625', 'From $7,500/mo', '$497', '$997', '$1,497', '$1,500 setup', '$3,500 setup', '$1,997'];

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
  const searchable = `${text} ${title} ${description} ${meta(html, 'property', 'og:title') || ''} ${meta(html, 'property', 'og:description') || ''}`.toLowerCase();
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
  if (/guarantee/i.test(text)) {
    // Allowed only in negations ("does not guarantee", "never guaranteed").
    const hits = text.match(/[^.]{0,80}guarantee[^.]{0,40}/gi) || [];
    for (const hit of hits) if (!/\b(not|never|no|nobody|cannot)\b[^.]*guarantee/i.test(hit)) fail(`check guarantee wording: "${hit.trim()}"`);
  }

  if (/get my free scan/i.test(text)) fail('old CTA "Get my free scan" still visible (master brief: Get My Free Audit)');
  if (!showCrisisSetup && rel === '/services/crisis-response' && /\$10,000|\$30,000/.test(text)) fail('Crisis setup price shown before approval');
  if (rel === '/compare' && !publishCompare && !noindex) fail('/compare must stay noindex until competitor prices are re-verified');
  if (rel === '/' ) {
    if (title !== TAGLINE) fail('Home <title> must be the locked tagline');
    if (meta(html, 'property', 'og:title') !== TAGLINE) fail('Home og:title must be the locked tagline');
    if (!text.includes(HERO)) fail('Home hero H1 missing');
    if (!text.includes('Free Digital Presence & Reputation Audit')) fail('audit heading missing on Home');
    if (!text.includes(CTA)) fail('Get My Free Audit CTA missing on Home');
    if (!text.includes(PROMISE)) fail('free-scan promise missing on Home');
    if (!text.includes('Find out what the world sees when it searches for you.')) fail('final CTA line missing on Home');
    const sections = (html.match(/<main[\s\S]*<\/main>/) || [''])[0].match(/<section[\s>]/g) || [];
    if (sections.length !== 6) fail(`Home must have exactly 6 sections, found ${sections.length}`);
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
for (const route of ['enterprise.html', 'private-client.html', 'pricing.html']) {
  if (existsSync(join(DIST, route))) problems.push(`${route} exists; it needs approved, validated scope first`);
}
const auditSelector = /auditPathSelector:\s*true/.test(site);
const home = existsSync(join(DIST, 'index.html')) ? readFileSync(join(DIST, 'index.html'), 'utf8') : '';
if (!auditSelector && /name="(quick_path|audit_path)"/.test(home)) problems.push('personal/business selector is visible before backend approval');
if (/reputation score/i.test(visibleText(home))) problems.push('Home mentions a reputation score (not approved for launch)');
// Homepage comparison chart: verified cells only, every firm sourced and dated.
const hc = (home.match(/<div class="home-compare"[\s\S]*?<\/table>[\s\S]*?<\/div>\s*<\/div>/) || [''])[0];
if (hc) {
  if (/>\s*Unknown\s*</.test(hc)) problems.push('home comparison chart shows "Unknown" (only fully verified rows may appear)');
  for (const host of ['reputationpros.com', 'reputationx.com', 'reputationdefender.com']) {
    if (!hc.includes(host)) problems.push(`home comparison chart is missing a source link for ${host}`);
  }
  if (!/checked \d{1,2} \w+ \d{4}/.test(visibleText(hc))) problems.push('home comparison chart is missing its check date');
  if (/\b(best|#1|number one|only firm|better than|cheaper than|faster than)\b/i.test(visibleText(hc))) problems.push('home comparison chart contains a superiority claim');
}
const robots = existsSync(join(DIST, 'robots.txt')) ? readFileSync(join(DIST, 'robots.txt'), 'utf8') : '';
if (/Disallow:\s*\/thank-you/.test(robots)) problems.push('robots.txt blocks /thank-you; it must rely on noindex (master brief)');
for (const required of ['robots.txt', 'llms.txt', 'og.png', 'favicon.ico', 'favicon.svg', 'apple-touch-icon.png']) {
  if (!existsSync(join(DIST, required))) problems.push(`${required} missing`);
}

if (problems.length) {
  console.error(`Copy check failed (${problems.length}):\n- ` + problems.join('\n- '));
  process.exit(1);
}
console.log(`Copy check passed: ${files.length} pages. Prices shown: ${showPrices}.`);
