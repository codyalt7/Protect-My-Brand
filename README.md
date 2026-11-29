# ProtectMyBrand: website

The marketing site and free-audit front end for **Protect My Brand LLC** ([protectmybrand.com](https://www.protectmybrand.com)). ProtectMyBrand, Reputation Intelligence.

> Protect My Brand: your name, fixed and built in Google and AI search.

Built to these documents, in this order of authority (newer wins where wording conflicts; technical and legal safeguards always stay):
1. [`docs/build-brief.md`](docs/build-brief.md): the original 13-section build brief, which stays mandatory for exact technical details.
2. [`docs/final-handoff.md`](docs/final-handoff.md): the brand and website handoff. It contains the master brief (§01–07) plus the evidence-first audit spec (§08–10). `.docx` alongside.
3. [`docs/competitive-strategy-update.md`](docs/competitive-strategy-update.md): the competitive intelligence and product strategy update. It is internal and supplements the handoff. `.docx` alongside.
4. [`docs/comparison-pricing-handoff.md`](docs/comparison-pricing-handoff.md): the homepage comparison module, `/compare`, the proposed pricing ladder, and release gates. `.docx` alongside.

**Strategy:** Acquire through free intelligence audits → Monetize through Build, Repair, Protect and Crisis → Retain through recurring intelligence and monitoring → Expand through Private Client and Enterprise → Scale through proprietary technology, white-label reports and API access.

**What to build next, and what needs approval or infrastructure:** [`docs/roadmap.md`](docs/roadmap.md). It has three tracks: website now, backend, and future products. Track B and C items are flagged `INFRA`, `API`, `PRICING`, `OPS`, `LEGAL`, or `BRANDEN`.

More docs:
- [`docs/go-live.md`](docs/go-live.md): the three-stage go-live plan (site, payments and email, scanner hand-off) and who does each step.
- [`docs/flows.md`](docs/flows.md): backend flows plan (Vercel, Supabase, Inngest, Resend, Whop), account ownership and the data model; the schema is in `supabase/migrations/`.
- [`report-kit/README.md`](report-kit/README.md): the audit report format (JSON schema), the branded PDF report, and the report and confirmation emails for the scanner backend.
- [`docs/brand/README.md`](docs/brand/README.md): brand kit and logo rules.
- [`docs/strategy.md`](docs/strategy.md): research and go-to-market plan.
- [`docs/launch-checklist.md`](docs/launch-checklist.md): what is left before launch, and who owns it.

## Stack

- **[Astro](https://astro.build) 7, static output.** Plain HTML with inline CSS and almost no JavaScript. Home is about 135 KB raw (HTML with inline CSS and JS, excluding the font); the HTML alone is about 21 KB gzipped. `npm run build` prints the current figures.
- **Inter variable font**, self-hosted and latin-subset, in `public/fonts/`.
- **Plain JavaScript** in `public/js/` for the scanner, tags, and page behavior. It is not bundled, so it can be diffed against the live `app.js`.
- **Vercel** hosting. `vercel.json` holds redirects, security headers, and the CSP.

```bash
npm install
npm run dev          # http://localhost:4321 (preview host: no live scans, no tags)
npm run build        # dist/ + page-weight report
npm run check:copy   # brief compliance checks on dist/
npm test             # end-to-end scanner tests, all network mocked
npm run test:report  # report kit checks (schema, counts, refused data)
npm run report:samples  # render the sample report PDFs and emails to report-kit/out/
```

## Pages

| Path | Notes |
|---|---|
| `/` | Six sections only. Hero: "Be Found. Be Trusted. Be Protected." plus the audit block. |
| `/individuals`, `/businesses` | Audience pages (master brief §03). Each preselects its audit path. |
| `/services/reputation-repair`, `/services/reputation-monitoring`, `/services/build-visibility`, `/services/crisis-response` | Repair, Protect, Build (presence-scan variant), Crisis. |
| `/free-scan` | The audit form, inline, in two steps. `?variant=presence` switches the copy; `?path=personal` or `?path=business` preselects the path. |
| `/thank-you` | Noindex. No timer; personalizes from sessionStorage. |
| `/pricing` | Approved plans from `src/data/pricing.ts`, with a "Which one do you need?" guide. Repair Intro is highlighted, Repair Private is by application, Owner + Business covers an owner's name and the business (setup from $4,500, then monthly), Crisis is a custom proposal. Generated only while a plan is public. |
| `/plans.json` | Machine-readable public plans for the audit report kit (prices, terms, checkout links, upgrade ladder, Protect add-on). Noindex. |
| `/about`, `/contact`, `/compare` | `/compare` is published (indexable, footer, sitemap): verified provider rows only, each claim sourced and dated. It unpublishes itself if claims pass 90 days; re-verify quarterly. |
| `/legal/privacy`, `/legal/terms`, `/legal/cookies` | Drafts for counsel review. |
| `/lp/*` | Ads landers, off-nav: `repair`, `executives`, `attorneys`, `doctors`, `creators`, `creator-reputation`, `brands`, `local-business`, `contractors`, `get-on-google`. Content is in `src/data/landers.ts`. |

## Switches (open decisions)

All in `src/config/site.ts` (`DECISIONS`) or `public/js/config.js`:

- `showPrices`: **on** (Cody approved the ladder, 29 Nov 2026). Off hides every ProtectMyBrand price and stops generating `/pricing`.
- `showCrisisSetup`: **on** (Crisis approved from $10,000 per project). Only `check:copy` reads it: off makes the check fail if Crisis figures appear.
- `homeCompare`: the homepage comparison module in section 4 ("More than reputation management."), comparing service focus against categories. Default **on**. Only rows marked `ready` in `src/data/compare.ts` show.
- `publishCompare`: **on**. `/compare` shows only providers whose every claim is verified, approved, and checked within 90 days. If fewer than ProtectMyBrand plus two providers qualify on the build date, the page unpublishes itself (noindex, out of the footer, sitemap and homepage link) rather than failing the build. Every claim is dated 29 Nov 2026, so re-verify by 26 Feb 2027; the log is in [`docs/research/competitor-selection.md`](docs/research/competitor-selection.md).
- Pricing: **on**, approved by Cody on 29 Nov 2026 (intro $498 every 29 days, plus the ladder). `src/data/pricing.ts` holds the plans and release gates. A plan shows only when `showPrices` is on, the plan is approved, and its setup, cadence, minimum term, cancellation, and scope are filled. `/pricing` is generated only then. The old `/pricing` redirect has been removed; `check:copy` fails if it comes back while `/pricing` exists. Later decisions: Repair Core $2,500/mo; Repair Private by application (one-time setup $7,500–$25,000, then a monthly fee set by severity); Owner + Business: setup from $4,500, then a monthly fee set by the audits.
- `auditPathSelector`: show the personal/business choice in the hero and form. Default **off** until Branden approves the backend contract. Launch is the existing single-subject scan with a rebranded UI.
- `notePathInIntake` (in `public/js/config.js`): add an "Audit path:" line to the notes field. Default **off**, so the payload is identical to the live site's.
- `bookingUrl`, `phone`, `sameAs`: empty until supplied. "Book a call" falls back to email.
- `applyUrl`: the application link for Repair Private (by application and consult call). Best: a booking page that asks the application questions first (for example a Calendly routing form). Empty falls back to `bookingUrl`, then to an email with the application questions filled in.
- `ga4Id`: GA4 measurement ID. Empty means GA4 is off.
- `sendAttribution`: send stored UTMs and gclid with the intake. Off until Branden confirms the API accepts the field.
- `thankYouStatusPolling`: show real scan status on `/thank-you`. Off until Branden confirms.

## Hosting and checkout

- **Hosting: Vercel**, the same as the current live site.
  - Connect this repo to the existing project. `vercel.json` holds the build settings, redirects, headers, and CSP.
  - Use Node 22 or newer.
  - Roll back with Vercel Instant Rollback.
  - Full steps are in [`docs/launch-checklist.md`](docs/launch-checklist.md#deploy-steps-vercel).
- **Checkout: Whop** (replaced Commas, 29 Nov 2026). The site shows approved prices but never takes payment.
  - Each plan can carry an optional `checkoutUrl` (a Whop checkout link) in `src/data/pricing.ts`.
  - When set, `/pricing` shows "Start this plan" for that plan.
  - Plans must exist in Whop with the same price and billing interval first. Existing subscribers billed through Commas stay there until they end or are moved with their agreement.

## Free-scan contract (do not break)

Ported from the live `config.js?v=36` and `app.js?v=live-42` (brief §13).

- **Endpoints by hostname.** `protectmybrand.com` and `www` use the production Railway service. `pmb-v2-staging.vercel.app` and the old ChatGPT preview host use staging. Any other host is preview only: no intake call and no Turnstile.
- **Payload.** `POST /public/free-scan` with the same 18 JSON fields in the same order, `intake_version: 2`, and the fixed `concerns` list. Optional answers are folded into `specific_issue`, exactly as before.
- **Turnstile site key** `0x4AAAAAAE8MZL4QMVhZkYA6`. Secrets never go in browser code.
- **sessionStorage keys** are unchanged: `pmbScan`, `pmbScanSessionToken`, `pmbReportEmail`, `pmbReportFirstName`, `pmbThankYouStartedAt`.

**What changed on purpose:**

- **Audit path.** A personal/business selector is built but switched off (`auditPathSelector`, `notePathInIntake`). With both off, which is the launch default, the payload, notes field included, is exactly what the live site sends.

- **Conversions.** The Google Ads conversion (`AW-16453829164/OSawCO70iYIdEKyE5qU9`) and the ChatGPT `lead_created` event fire **only when the scan is accepted**, meaning a `scan_session_token` and `request_id` came back. They never fire when the API only queued a confirmation email. The live site fired on any HTTP 200. Both events use `submission_id` as the transaction or event id.
- **No fake progress.** The thank-you page has no countdown and never claims the report was sent.
- **Errors.** A Turnstile or bad-input error returns the visitor to the form with a fresh security check, so they never retry with a used token.
- **Personal data in URLs.** The hero name never stays in the URL, so it can't leak into tag hits.

`npm test` covers all of this against mocked APIs. The test fails if the old conversion timing comes back.

## Tracking

`public/js/tags.js` runs on every page and loads tags on **production hosts only**:

- **Google tag** (Ads, plus GA4 when configured), with Consent Mode v2.
- **ChatGPT Ads pixel.** It waits for consent where consent is required.
- **Consent.** A cookie notice with Accept/Decline. Global Privacy Control counts as Decline. Europe and UK time zones default to off until the visitor accepts.
- **Attribution.** UTMs, gclid, gbraid, wbraid, and the landing path are stored first-party in `localStorage`.

Add any new tag origin to the CSP in `vercel.json` in the same deploy.

## Copy rules (enforced by `npm run check:copy`)

These all fail the check:

- More or fewer than one H1 on a page.
- A missing canonical, OG tags, or a description over 160 characters.
- A word from the brief's forbidden-word list.
- A guarantee claim. The word may appear only in negations.
- Fear or scarcity phrases.
- A visible `[PLACEHOLDER]`.
- Suggested prices while `showPrices` is off.
- A missing promise on Home, Free Scan, or any lander.
- The tagline missing from the footer, the Home title, or Home `og:title`.

## Regenerating images

```bash
node scripts/assets/render-images.cjs   # og.png, apple-touch-icon.png, favicon.ico, brand/pmb-mark-512.png
```
