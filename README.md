# ProtectMyBrand: website

The marketing site and free-audit front end for **Protect My Brand LLC** ([protectmybrand.com](https://www.protectmybrand.com)). ProtectMyBrand, Reputation Intelligence.

> Protect My Brand: your name, fixed and built in Google and AI search.

Built to two documents:
- the original build brief in [`docs/build-brief.md`](docs/build-brief.md);
- the **master brief** rebrand addendum in [`docs/master-brief.md`](docs/master-brief.md) (original `.docx` alongside). It covers the wordmark, palette, hero, Free Digital Presence & Reputation Audit, personal and business paths, and audience pages. Where the two conflict, the master brief controls; the technical and legal safeguards stay the same.

More docs:
- [`docs/brand/README.md`](docs/brand/README.md): brand kit and logo rules.
- [`docs/strategy.md`](docs/strategy.md): research and go-to-market plan.
- [`docs/launch-checklist.md`](docs/launch-checklist.md): what is left before launch, and who owns it.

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
| `/` | Six sections only. Hero: "Be Found. Be Trusted. Be Protected." plus the audit block. |
| `/individuals`, `/businesses` | Audience pages (master brief §03). Each preselects its audit path. |
| `/services/reputation-repair`, `/services/reputation-monitoring`, `/services/build-visibility`, `/services/crisis-response` | Repair, Protect, Build (presence-scan variant), Crisis. |
| `/free-scan` | The audit form, inline, in two steps. `?variant=presence` switches the copy; `?path=personal` or `?path=business` preselects the path. |
| `/thank-you` | Noindex. No timer; personalizes from sessionStorage. |
| `/about`, `/contact`, `/compare` | `/compare` stays unpublished (noindex, not in the footer or sitemap) until competitor prices are re-verified. |
| `/legal/privacy`, `/legal/terms`, `/legal/cookies` | Drafts for counsel review. |
| `/lp/*` | Ads landers, off-nav: `repair`, `executives`, `attorneys`, `doctors`, `creators`, `creator-reputation`, `brands`, `local-business`, `get-on-google`. Content is in `src/data/landers.ts`. |

## Switches (open decisions)

All in `src/config/site.ts` (`DECISIONS`) or `public/js/config.js`:

- `showPrices`: publish the starting prices from brief §12. Default **off**; the master brief says pricing is still unapproved.
- `showCrisisSetup`: show the $10k–$30k Crisis setup range. Default **off** until confirmed.
- `publishCompare`: put `/compare` live (footer link, sitemap, indexable). Default **off** until competitor prices and scope are re-verified.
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

- **Audit path.** The form asks whether the audit is for a person or a business. The answer goes in the existing notes field as the first line, `Audit path: Personal` or `Audit path: Business`. No new API field is added. Branden should confirm the backend uses it.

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
