// @ts-check
import { defineConfig } from 'astro/config';

// Static output. Vercel serves dist/ with cleanUrls (see vercel.json), so
// /about is served from about.html and old *.html links redirect cleanly.
export default defineConfig({
  site: 'https://www.protectmybrand.com',
  output: 'static',
  trailingSlash: 'never',
  build: {
    format: 'file',
    inlineStylesheets: 'always',
  },
  compressHTML: true,
  devToolbar: { enabled: false },
});
