# Protect My Brand: website

The marketing site and free-scan front end for **Protect My Brand LLC** ([protectmybrand.com](https://www.protectmybrand.com)).

> Protect My Brand: your name, fixed and built in Google and AI search.

Built to the build brief in [`docs/build-brief.md`](docs/build-brief.md). Research and the go-to-market plan are in [`docs/strategy.md`](docs/strategy.md). What is left before launch, and who owns it, is in [`docs/launch-checklist.md`](docs/launch-checklist.md).

## Stack

- **[Astro](https://astro.build) 7, static output.** Plain HTML with inline CSS and almost no JavaScript. Home is about 27 KB gzipped, excluding the font.
- **Inter variable font**, self-hosted and latin-subset, in `public/fonts/`.
- **Plain JavaScript** in `public/js/` for the scanner, tags, and page behavior. It is not bundled, so it can be diffed against the live `app.js`.
- **Vercel** hosting. `vercel.json` holds redirects, security headers, and the CSP.

```bash
npm install
npm run dev          # http://localhost:4321 (preview host: no live scans, no tags)
npm run build        # dist/ + page-weight report
npm run check:copy   # brief compliance checks on dist/
npm test             # end-to-end scanner tests, all network mocked
```

## Pages

| Path | Notes |
|---|---|
| `/` | Six sections only (brief §4.1). |
| `/services/reputation-repair`, `/services/reputation-monitoring`, `/services/build-visibility`, `/services/crisis-response` | Repair, Protect, Build (presence-scan variant), Crisis. |
| `/free-scan` | Two-step form inline. `?variant=presence` switches the copy. |
| `/thank-you` | Noindex. No timer; personalizes from sessionStorage. |
| `/about`, `/contact`, `/compare` | `/compare` is footer-only and uses the brief's verified competitor figures. |
| `/legal/privacy`, `/legal/terms`, `/legal/cookies` | Drafts for counsel review. |
| `/lp/*` | Ads landers, off-nav: `repair`, `executives`, `attorneys`, `doctors`, `creators`, `creator-reputation`, `brands`, `local-business`, `get-on-google`. Content is in `src/data/landers.ts`. |

## Switches (open decisions)

All in `src/config/site.ts` (`DECISIONS`) or `public/js/config.js`:

- `showPrices`: publish the starting prices from brief §12. Default **off**.
- `bookingUrl`, `phone`, `sameAs`: empty until supplied. "Book a call" falls back to email.
- `ga4Id`: GA4 measurement ID. Empty means GA4 is off.
- `sendAttribution`: send stored UTMs and gclid with the intake. Off until Branden confirms the API accepts the field.
- `thankYouStatusPolling`: show real scan status on `/thank-you`. Off until Branden confirms.

## Free-scan contract (do not break)

Ported from the live `config.js?v=36` and `app.js?v=live-42` (brief §13).

- **Endpoints by hostname.** `protectmybrand.com` and `www` use the production Railway service. `pmb-v2-staging.vercel.app` and the old ChatGPT preview host use staging. Any other host is preview only: no intake call and no Turnstile.
- **Payload.** `POST /public/free-scan` with the same 18 JSON fields in the same order, `intake_version: 2`, and the fixed `concerns` list. Optional answers are folded into `specific_issue`, exactly as before.
- **Turnstile site key** `0x4AAAAAAE8MZL4QMVhZkYA6`. Secrets never go in browser code.
- **sessionStorage keys** are unchanged: `pmbScan`, `pmbScanSessionToken`, `pmbReportEmail`, `pmbReportFirstName`, `pmbThankYouStartedAt`.

**What changed on purpose:**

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
node scripts/assets/render-images.cjs   # public/og.png and public/apple-touch-icon.png
```
