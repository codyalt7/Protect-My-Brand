import type { APIRoute } from 'astro';
import { SITE, DECISIONS } from '../config/site';
import { publicPlans } from '../data/pricing';
import { compareLive } from '../data/compare';
import { LANDERS } from '../data/landers';
import { publishedGuides } from '../lib/guides';

// Indexable pages only. /thank-you, /welcome, /404, and staging never appear here.
const PAGES = [
  '/',
  '/services/reputation-repair',
  '/services/reputation-monitoring',
  '/services/build-visibility',
  '/services/crisis-response',
  '/free-scan',
  '/about',
  '/contact',
  ...(compareLive() ? ['/compare'] : []),
  ...(publicPlans().length ? ['/pricing'] : []),
  '/individuals',
  '/businesses',
  '/legal/privacy',
  '/legal/terms',
  '/legal/cookies',
  ...LANDERS.map((lander) => `/lp/${lander.slug}`),
  '/lp/page-one', // long-form individuals lander (src/pages/lp/page-one.astro)
  '/local', // local business offers (Cody, 3 Dec 2026)
  ...(publishedGuides().length ? ['/guides', ...publishedGuides().map((g) => `/guides/${g.slug}`)] : []),
];

export const GET: APIRoute = () => {
  const lastmod = new Date().toISOString().slice(0, 10);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.map((path) => `  <url><loc>${SITE.url}${path === '/' ? '/' : path}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
