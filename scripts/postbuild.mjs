// Prints page weights after a build so the homepage budget (§5.6) stays visible.
import { readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const dist = new URL('../dist/', import.meta.url).pathname;
const files = ['index.html', 'free-scan.html', 'js/config.js', 'js/tags.js', 'js/site.js', 'js/scanner.js'];
let total = 0;
for (const f of files) {
  const buf = readFileSync(dist + f);
  const gz = gzipSync(buf).length;
  if (f === 'index.html' || f.startsWith('js/')) total += buf.length;
  console.log(`${f.padEnd(18)} ${String(buf.length).padStart(7)} B  (${gz} B gzip)`);
}
console.log(`Home HTML+CSS+JS (raw, excl. font): ${(total / 1024).toFixed(1)} KB (budget 200 KB)`);
console.log(`Font: ${(statSync(dist + 'fonts/inter-latin-var.woff2').size / 1024).toFixed(1)} KB`);
