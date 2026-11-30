# Search and AI-answer setup (SEO, AEO, GEO)

**Status:** checked 30 Nov 2026 across all 27 pages.

## What the site does

**Crawling**
- `robots.txt` allows every search engine and AI crawler. The main ones are listed by name: Googlebot, Google-Extended, Bingbot, Applebot(-Extended), GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-SearchBot, Claude-User, PerplexityBot, Perplexity-User, Amazonbot, Meta, Mistral, DuckAssistBot and CCBot.
- `/api/` is disallowed, because forms, webhooks and private report links live there.

**Sitemap**
- `/sitemap.xml` lists every indexable page, with the build date as `lastmod`.
- Noindex pages (`/thank-you`, `/404`, the unpublished `/compare`) are left out, and `npm run check:copy` enforces that.

**Summaries for AI assistants**
- `/llms.txt` is a short summary of the company, services, prices, limits and contact details. Every page links to it through `<link rel="alternate">`.
- `/llms-full.txt` adds every public plan with its price, setup, billing, minimum term, cancellation and scope. It's generated from `src/data/pricing.ts`, so it always matches `/pricing`.

**Meta tags (every page)**
- A unique title and description, and a canonical URL on `www.protectmybrand.com`.
- `max-snippet:-1, max-image-preview:large`, so search engines and AI can quote fully.
- Open Graph and Twitter cards, plus `og:locale en_US`.
- Every `*.vercel.app` host sends `noindex`, so only the real domain is indexed.

**Structured data (JSON-LD)**
- `Organization` on every page: legal name, logo, slogan, email, full mailing address, the United States as the service area, and `knowsAbout` topics.
- `WebSite` on the homepage.
- `Service` on each service page, with an `OfferCatalog` of that service's plans and prices.
- An `OfferCatalog` of every public plan on `/pricing`.
- `FAQPage` wherever a page has FAQs.
- `BreadcrumbList` on inner pages, and `ContactPage` on `/contact`.

**Layout**
- No page scrolls sideways, spills off-screen, overlaps text or uses text under 12px at 360, 390, 768, 1024, 1280, 1440 or 1920px wide.
- Header links and buttons have tap targets of at least 44px on phones. The QA script is in the session notes; the site tests cover the forms.

## At launch (once www.protectmybrand.com points at this site)

1. **Google Search Console.** The domain is already verified by a DNS record. Submit `https://www.protectmybrand.com/sitemap.xml`, then use URL Inspection → Request indexing on `/`, `/pricing` and the four service pages.
2. **Bing Webmaster Tools.** Import the site from Search Console (one click), then submit the sitemap. ChatGPT search draws on Bing's index.
3. **IndexNow.** Run `npm run seo:indexnow`. It reads the live sitemap and notifies Bing, Yandex, Seznam and Naver of every page. The key file `public/<key>.txt` must stay deployed.
4. **Official profiles (`sameAs`).** Add the links to `DECISIONS.sameAs` in `src/config/site.ts`: the Google Business Profile, LinkedIn company page, and any Facebook, Instagram, X, YouTube, BBB or Yelp pages. AI systems use these to confirm the business is one entity. Each profile should show the same name, website and email.

## What moves rankings from here

The site's technical setup is done. What moves rankings now happens off the site and over time:
- **Business Profile and reviews:** a Google Business Profile with steady, genuine reviews.
- **Consistent listings:** the same company details in directories.
- **Links and mentions:** from real publications.
- **Content:** a small library of plain answers to the questions people ask, such as how to remove a negative result, what reputation management costs, or how to get a business into Google's AI answers. Each answer should be written answer-first, dated, and sourced.
