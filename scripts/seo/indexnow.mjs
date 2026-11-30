// Tell Bing (and the other IndexNow engines) about every page in the sitemap.
// ChatGPT search draws on Bing's index, so this helps new pages show up in AI answers sooner.
// Run after a deploy to the live domain: npm run seo:indexnow
// The key is public by design: the matching file sits at the site root.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const HOST = 'www.protectmybrand.com';
const ROOT = new URL('../../', import.meta.url).pathname;
const keyFile = readdirSync(join(ROOT, 'public')).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error('IndexNow key file missing in public/');
const key = readFileSync(join(ROOT, 'public', keyFile), 'utf8').trim();
const sitemap = await (await fetch(`https://${HOST}/sitemap.xml`)).text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!urlList.length) throw new Error('no URLs in the live sitemap');
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${keyFile}`, urlList }),
});
console.log(`IndexNow: ${res.status} for ${urlList.length} URLs`);
if (res.status >= 300) process.exit(1);
