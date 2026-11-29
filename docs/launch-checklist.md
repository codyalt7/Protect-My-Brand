# Launch checklist and open decisions

Status of the brief's acceptance checklist (§11), plus what each owner still needs to do. ✅ = done in this repo and checked. ⏳ = waiting on a person or a deploy.

## Needs Cody

| Item | Where to change it | Default until decided |
|---|---|---|
| Publish prices? (brief §12 table, or the alternative in `docs/strategy.md` §4) | `src/config/site.ts` → `DECISIONS.showPrices` and `SUGGESTED_PRICES` | Hidden. Pages say "Your free scan includes the figure for your case." |
| GA4 measurement ID | `public/js/config.js` → `ga4Id` | GA4 off. Google Ads and the ChatGPT pixel work without it. Add GA4 to the Privacy and Cookie pages when you turn it on. |
| Booking URL (Calendly, SavvyCal...) | `src/config/site.ts` → `DECISIONS.bookingUrl`; add its origin to the CSP in `vercel.json` if embedded | "Book a call" opens an email with subject "Book a call". |
| Published phone number | `src/config/site.ts` → `DECISIONS.phone` | Email only. |
| LinkedIn or other real profiles for schema `sameAs` | `src/config/site.ts` → `DECISIONS.sameAs` | None. |
| Keep "cancel anytime"? | `DECISIONS.cancelAnytime` | Shown, because the live pricing page says it. Must match checkout. |

## Needs Branden

| Item | Why |
|---|---|
| **Turnstile hostnames.** If this deploys as a new Vercel project, add its staging hostname in Cloudflare and in `public/js/config.js` (`stagingHost` list). | The widget only works on allow-listed hosts. `pmb-v2-staging.vercel.app` and both production hosts already work. |
| **Confirm the intake still answers the same way** (`scan_session_token` + `request_id` on accept; `confirmation_required` or `verification_required` when email confirmation is needed). | Conversions now fire only on an accepted scan (see README). If the email-confirmation link starts the scan, the conversion for that path must fire server-side or from the page the link opens. Tell us where that link lands. |
| **Attribution fields.** Will the API accept an `attribution` object (utm_*, gclid, gbraid, wbraid, landing path)? | Stored first-party today. Flip `sendAttribution: true` in `config.js` once the API accepts it. |
| **Real scan status for /thank-you.** Can `GET /public/free-scan/session` report queued / searching / verifying / building_report? | Code is ready behind `thankYouStatusPolling`. Off by default; the page shows honest static copy. |
| **Proof assets**: founder photo, a short sourced bio, consented before/after screenshots, review profile. | Replace the `[PLACEHOLDER]` comments on Home, About, landers. |
| **Physical mailing address for CAN-SPAM** in marketing email. | Not shown on the site (no invented address). |
| **One staging scan end to end** with a real test mailbox, then **one production scan with permission** after launch. | Brief §13.8 items 5 and 9. Not done here: this environment must not submit real scans. |

## Needs counsel

- Terms: the billing, cancellation, and refund paragraph (written to match "cancel anytime"; confirm against checkout), plus governing law (Florida) and venue (Miami-Dade).
- Privacy: the "sharing" opt-out language for state privacy laws; the Enhanced Conversions disclosure.
- The "Under 18" option in the scan form (kept from the live form, flagged in code).
- The consent approach: opt-out in the US (banner + Global Privacy Control honored), opt-in for Europe/UK time zones.

## Deploy steps

1. Point a Vercel project at this repo (framework: Astro; build `npm run build`; output `dist`). `vercel.json` carries redirects, headers, and the CSP.
2. Deploy to staging first (`pmb-v2-staging.vercel.app` or a new host after Branden adds it to Turnstile). Staging posts to the **staging** Railway API and never loads ad tags.
3. Run `npm run build && npm run check:copy && npm test` (all must pass).
4. Swap the production domain. Keep the apex → www redirect (308) and HSTS as today; they are Vercel domain settings.
5. After launch: submit `https://www.protectmybrand.com/sitemap.xml` in Search Console, check the Google Ads conversion in Tag Assistant on one permitted production scan, and watch coverage and 404s for 30 days.

## Acceptance checklist (brief §11)

**Clarity and lean scope**
- ✅ Home has exactly six sections: hero + scan, four services, how it works, proof line, five FAQs, final CTA.
- ✅ Main nav: Repair, Protect, Build, Crisis, About + "Get my free scan". Landers are off-nav with no main navigation.
- ✅ Word caps respected (lander H1 ≤ 12, opening ≤ 40, blocks ≤ 50). One brief H1 (doctors) was 14 words and was trimmed to 12.
- ✅ No empty pages in the sitemap or nav.

**Copy and compliance**
- ✅ Locked tagline word for word in the footer, the Home `<title>`, Home `og:title`, schema `slogan`, and `llms.txt`.
- ✅ Hero H1, subline, CTA, and the free-scan promise word for word (Home, Free Scan, every lander).
- ✅ No guarantees anywhere ("guarantee" appears only in negations; checked by `npm run check:copy`).
- ✅ Forbidden-word list clean (checked automatically).
- ✅ No invented reviews, logos, stats, or results. Placeholders are HTML comments, never fake content. Founder shows a monogram, not a stock photo.
- ✅ Suggested prices not published; $498/mo not used (checked automatically).
- ⏳ Terms, Privacy, and Cookies drafted to match the tools on the site; counsel review pending.

**Design and quality**
- ✅ Mobile-first; no horizontal overflow at 360, 390, or 1280 px on any page; no text under 12 px (checked with Playwright).
- ✅ Self-hosted, subset Inter variable font (73 KB); no Google Fonts request.
- ✅ Home weighs about 94 KB raw (HTML + inline CSS + JS, excluding the font); about 27 KB gzipped. Budget is 200 KB.
- ✅ Branded 404, favicon (ICO + SVG), apple-touch-icon, new 1200×630 OG image.
- ✅ `prefers-reduced-motion` honored; motion is under 200 ms.

**SEO and AI**
- ✅ Unique titles, descriptions under 160 characters, self-canonicals on www, OG and Twitter tags on every indexable page.
- ✅ JSON-LD: Organization (every page), WebSite (Home), Service (4 service pages), FAQPage (Home, service pages, landers), Person (About; brief facts only), BreadcrumbList.
- ✅ `llms.txt`, `robots.txt`, XML sitemap (no thank-you, no 404).
- ✅ `/thank-you` is noindex (meta + `X-Robots-Tag` header). Staging host gets `X-Robots-Tag: noindex`.

**Scan flow and tracking** (verified with mocked APIs in `npm test`; real staging run pending)
- ✅ Same endpoints, same JSON payload (key order included), same Turnstile site key, same sessionStorage keys.
- ✅ Hero field pre-fills the form; `/?access=scan` works (Vercel redirect + client fallback); presence copy on Build, `/lp/local-business`, `/lp/get-on-google`.
- ✅ Two-step form, Turnstile, consent links, no card, no phone.
- ✅ Thank-you page has no fake timer and never claims the report was sent.
- ✅ Shared tracking snippet on every public page (production host only).
- ✅ The Google Ads conversion fires only when a scan is accepted, with `transaction_id` = `submission_id`. It does not fire on a confirmation-only response, on errors, or on staging or preview hosts.
- ✅ The ChatGPT pixel loads on every public page; its lead event follows the same rule with `event_id` = `submission_id`.
- ⏳ GA4 events are wired but inactive until a GA4 ID is set: `view_service`, `start_scan`, `scan_step_1`, `scan_submitted`, `scan_confirmed`, `book_call_click`. `booking_confirmed`, `phone_click`, `report_viewed`, and `outbound_social` need a booking tool, a phone number, report-email links, or social profiles first.
- ✅ CSP keeps both Railway hosts, Turnstile, the Google tags, and the ChatGPT pixel, and adds GA4.
- ✅ `/compare` uses only the brief's verified figures, is dated, and makes no disparaging claims.

**Migration**
- ✅ Every old URL in brief §10 has a permanent redirect, including the `.html` versions. `/pricing` → `/services/reputation-repair#pricing`.
- ⏳ Apex → www, HSTS: keep the current Vercel domain settings.
- ⏳ One staging end-to-end scan (Branden).
