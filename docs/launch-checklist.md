# Launch checklist and open decisions

This file tracks two things:
- the status of the original brief's acceptance checklist (§11);
- the launch gates in the master brief (§07), plus what each owner still needs to do.

✅ = done in this repo and checked. ⏳ = waiting on a person or a deploy.

## Master brief rebrand: status

- ✅ **Wordmark and descriptor.** "ProtectMyBrand" with the descriptor "Reputation Intelligence", on a shield and check redrawn as clean vectors.
  - Lockups: horizontal, compact, stacked, mono and reversed, all in `public/brand/`.
  - Icons: a shield-only favicon and apple-touch icon. No registration mark.
- ✅ **Palette.** Midnight navy `#071B31`, royal blue `#0868E8`, slate `#475569`, borders `#E3EAF2`, soft white `#F7F9FC`. AA contrast checked.
- ✅ **Homepage.** Hero "Be Found. Be Trusted. Be Protected." plus the positioning line.
  - Audit block: "Free Digital Presence & Reputation Audit" with the "Get My Free Audit" CTA and the promise word for word.
  - New service lines, audience links inside "What we do", and the proof line linking to the method and the limits.
  - The FAQs use audit wording. Final CTA: "Find out what the world sees when it searches for you."
  - Still exactly six sections, which `check:copy` verifies.
- ✅ **Personal and business audit paths** built but off until Branden approves the backend contract; `/individuals` and `/businesses` set path context for hints only. Nothing about enterprise or private-client service is published.
- ✅ **Pricing.** Superseded by Cody's decisions below (29 Nov 2026): approved prices are published.
- ✅ **`/compare`.** Published 29 Nov 2026 after a live re-check: indexable, in the footer and sitemap. The page never claims Crisis pricing is 20–30% under $8,000.
- ✅ **robots.txt** no longer blocks `/thank-you`. It relies on noindex, as the master brief asks.
- ✅ **Advertising tools never receive audit findings.** Conversions carry only the submission ID and, with Enhanced Conversions, a hashed email.

## Cody's decisions, 29 Nov 2026 (applied)

- **BrandYourself: left off** `/compare` entirely.
- **Intro $498 kept.** Repair Intro is shown as **$498 every 29 days** (that's how the live plan bills: 12 or 13 charges a year; confirm against the existing plan in Commas, then set up the same interval in Whop), with setup by severity as on the live site: $0 for light cases, from $2,500 when negatives are on page one. It is the highlighted entry plan on `/pricing` and on the Repair page.
- **Ladder approved and published:**
  - Repair Core ($2,500/mo; raised from the proposed $2,250 so it matches the $2,500 Intro setup for page-one negatives), Plus and Intensive;
  - Repair Private, the top tier: a **one-time setup of $7,500–$25,000, then a monthly fee set by the severity of the case**, **by application and consult call** only. It never gets a checkout button. Its "Apply" button uses `DECISIONS.applyUrl`, then `bookingUrl`, then an email with the application questions filled in;
  - Owner + Business: **setup from $4,500, then a monthly fee set by the severity of both cases**. Repair + Protect for the owner's own name and the business name, with separate findings for each (it starts with two free audits);
  - Build Starter, Pro and Authority;
  - Protect Managed, Plus and Executive;
  - Crisis, as a custom proposal from $10,000 per project.
  - New plans are billed monthly with no minimum term, and you can cancel anytime. This matches the site's existing "month to month, cancel anytime" commitment and the updated Terms.
- **Still not public:**
  - *Private Client and Enterprise:* priced, but held until their release gate (security, access, contracts, staffing) is met.
  - *Protect Digital, Personal and Business* ($49/$99/$199): future software.
  - `check:copy` fails if any of these appears.
- **Pages:**
  - `/pricing` is live, with a footer link and a sitemap entry; the legacy `/pricing` redirect was removed.
  - The Repair, Build, Protect and Crisis pages show their plans.
  - The homepage cost FAQ and the landers use the approved starting prices.
- **Design:**
  - The homepage comparison was rebuilt as a plan-style table: a raised ProtectMyBrand column, row icons, and neutral coverage pills.
  - `/compare` was rebuilt: a featured ProtectMyBrand card; grouped tables for firms and for software; prices shown as figures; numbered source notes with verification dates.
- ⏳ **Branden:**
  - configure checkout for the new plans before anyone can buy them (the site does not change checkout);
  - keep existing $498 customers on their current billing;
  - confirm Protect setup, which reads "quoted after your audit" until it's fixed.
- ⏳ **Counsel:** confirm the updated Terms billing clause (renews monthly, or every 29 days for Repair Intro).

## Comparison & Pricing Handoff: release report (29 Nov 2026)

Source: [`comparison-pricing-handoff.md`](comparison-pricing-handoff.md).

### What changed

| File | Change |
|---|---|
| `src/components/HomeCompare.astro` | The homepage module is now the service-focus comparison: "More than reputation management.", ProtectMyBrand vs Traditional ORM focus vs Local SEO focus, ready rows only, closing with the CTA, support line and promise |
| `src/pages/index.astro` | The module sits in section 4, after How it works. The homepage still has six sections. |
| `src/data/compare.ts` | Rewritten. `SERVICE_FOCUS` rows each have a ready flag. `PROVIDERS` stores every claim with provider, feature, status, source, checked date, scope and approval. Rows publish only when every claim is verified, approved and less than 90 days old. |
| `src/pages/compare.astro` | Provider table titled "Compare reputation intelligence services", with a source link and verified date on every claim. It is published and linked from the homepage module and the footer. |
| `src/data/pricing.ts` (new) | The full proposed ladder with §05 release gates. A plan shows only if it is approved, released, not a future software plan, and states setup, monthly price, billing cadence, minimum term, cancellation and scope. |
| `src/pages/[pricing].astro` (new) | The recommended pricing page. It is generated only when at least one plan is public. |
| `src/components/PriceSection.astro`, `src/config/site.ts`, `src/pages/lp/[slug].astro` | Prices now come from `pricing.ts`. The old suggested-price constants were removed. `publishCompare` is now on. |
| `scripts/check-copy.mjs`, `tests/run.mjs` | New guardrails and tests (below) |
| `src/styles/global.css` | Module, CTA and provider table styles, with mobile stacked cards |

### Tests

- `npm run check:copy` passes on 27 pages. It now fails on any of these:
  - a homepage module that is missing the headline, a column, the CTA or the promise;
  - "Planned" or "Unknown" in the homepage module;
  - superiority words in the module or on `/compare`;
  - any `/compare` claim without a source and date;
  - the unverified BrandYourself figure;
  - `/pricing` existing while prices are off, or the legacy `/pricing` redirect still present once it exists.
- `npm test`: 21/21 pass. New tests cover:
  - the module: categories, the hidden AI row, its position after How it works, six sections, and the CTA firing `compare_cta_click` plus `start_scan`;
  - `/compare`: verified providers only (BrandYourself left off), every claim sourced and dated, PMB's price "$498 … every 29 days", footer links to `/compare` and `/pricing`;
  - `/pricing`: 200, the full ladder in order, Repair Core $2,500, Repair Private by application (one-time setup range, no checkout button, application email fallback), Owner + Business $4,500, the five-service guide, and no unreleased offers.
- **Approval simulation.** Approving one plan, Repair Core, generated `/pricing` with only that plan, and `/compare` updated PMB's price. This also caught and fixed a bug: PMB's price is now tied to the approved plans. The files were restored afterwards.

### Approved vs pending claims

| Claim | Status |
|---|---|
| Home module rows: actual search findings, negative article strategy, digital presence, monitoring, personal and business | ✅ Published (approved services) |
| Home module row: AI search intelligence ("Planned") | ⏸ Hidden until backend B7 is validated and released |
| `/compare`: Reputation Pros, Reputation X, ReputationDefender, NetReputation, BrightLocal, Reputation.com, ProtectMyBrand | ✅ Verified live on 29 Nov 2026, published. BrightLocal is shown as "$31/mo billed annually (Track, 1 location; $41/mo billed monthly)". Reputation.com is shown as "$80/location/mo (Rep Core)". |
| `/compare`: BrandYourself | ❌ Left off by Cody, 29 Nov 2026 |
| Repair (incl. Intro $498 every 29 days), Build, Protect Managed tiers, Crisis | ✅ Approved by Cody on 29 Nov 2026 and published |
| Private Client, Enterprise | ⏸ Held until the release gate is met |
| Protect Digital, Personal and Business software tiers | ⏸ Future: never shown until the software is built |

### Open dependencies

- **Cody:**
  - confirm what checkout actually does today (the live plan is $498 every 29 days);
  - supply a booking link with application questions for Repair Private (`DECISIONS.applyUrl`).
- **Branden:** validate AI capture (B7) before the AI row can show; release gates for Build, Protect and Crisis capacity.
- **Counsel:** review the cancellation and refund wording now that prices are public (Terms and `/pricing`).
- **Every quarter and on any provider price change:** re-verify `/compare`. **Re-verify by 26 Feb 2027.** All claims share one date (29 Nov 2026), so a build after 27 Feb 2027 hides every competitor row at once and `/compare` unpublishes itself (noindex, out of the footer, sitemap and homepage link). The build itself keeps working.

### Rollback plan

- **Flags (a one-line change in `src/config/site.ts`, then rebuild and deploy):**
  - to hide `/compare` again, set `DECISIONS.publishCompare = false`; it becomes noindex and leaves the footer and sitemap;
  - to remove the homepage module, set `DECISIONS.homeCompare = false`; section 4 falls back to the method and limits line;
  - to pull prices, set `DECISIONS.showPrices = false`; every ProtectMyBrand price disappears and `/pricing` stops being generated (competitor prices on `/compare` stay).
- **Full revert:** `git revert <this commit>` restores the previous named-competitor homepage chart and `/compare` layout.
- **Untouched by this change:** checkout, existing customers, and the scanner contract.

## Final Handoff §08–10 and Competitive Strategy Update: status

- ✅ **Evidence-first audit copy.**
  - The audit support line and the customer audit description are in place.
  - The sample report is evidence-first: counts, positive, neutral and negative findings, "not you", "none found within checked scope", and routing with reasons.
  - All five routing rules, including "unresolved identity → clarify first", are on `/free-scan`, with the clean-audit limits.
- ✅ **Audience pages.** They describe only what the current audit covers. AI, impersonation, and privacy checks are not claimed for the audit.
- ✅ **Personal/business selector built but off**, as are the intake notes line. The payload is identical to the live site's, which tests verify.
- ✅ **`/lp/contractors`** added for the outbound Build segment. No outreach is sent.
- ✅ **`/compare` rebuilt** as a sourced deliverables benchmark with a build-time publish gate. "Unknown" is never shown as absent, and there are no superiority claims.
- ✅ **No roadmap items on the site.** `/enterprise`, `/private-client`, scores, AI or combined audits, and software tiers are not built. `check:copy` fails on those pages, held plan names and prices, and "reputation score" on Home; AI and combined-audit claims are checked by review.
- ⏳ **Branden:** a consented staging report to confirm the audit copy (links, positions, positive and neutral findings).
- ⏳ **Cody:** re-verify Reputation Pros and Reputation X on their live pages, update the cells and dates, then switch on `publishCompare`.
- ⏳ **Everything else** (backend, pricing, Private Client, Enterprise, outreach): see [`roadmap.md`](roadmap.md).

## Master brief launch gates (need people)

| Gate | Owner |
|---|---|
| Trademark search and clearance for the wordmark and mark; add ® only after registration | Cody / counsel |
| Confirm the scanner handles **business subjects**, presence findings, and report branding. Confirm the backend reads the `Audit path:` line in `specific_issue`. | Branden |
| Business-specific handling of the required age field (kept as-is per the existing contract) | Branden + counsel |
| ✅ Done 29 Nov 2026: providers verified live and `publishCompare` switched on. | Cody |
| ✅ Done 29 Nov 2026: Crisis approved (from $10,000 per project) and `showCrisisSetup` on. | Cody |
| Scope for PMB Private Client and PMB Enterprise before any page is built | Cody / Branden |
| Real proof assets (Google rating is used in reports), booking URL, GA4 ID, cancellation policy. No founder section on the site (Cody, 29 Nov 2026) | Cody / Branden |
| PMB Reputation Score: do not launch until its weights, evidence, and missing-data rules are defined | Branden |

## Needs Cody

| Item | Where to change it | Default until decided |
|---|---|---|
| Prices | Approved and on: `DECISIONS.showPrices`, plans in `src/data/pricing.ts` | Published 29 Nov 2026. |
| Repair Private application link (a booking page that asks the application questions) | `src/config/site.ts` → `DECISIONS.applyUrl` | Falls back to `bookingUrl`, then to an email with the application questions filled in. |
| GA4 measurement ID | `public/js/config.js` → `ga4Id` | GA4 off. Google Ads and the ChatGPT pixel work without it. Add GA4 to the Privacy and Cookie pages when you turn it on. |
| Booking URL (Calendly, SavvyCal...) | `src/config/site.ts` → `DECISIONS.bookingUrl`; add its origin to the CSP in `vercel.json` if embedded | The button reads "Request a call" and opens an email with subject "Book a call"; Crisis shows email only. |
| Published phone number | `src/config/site.ts` → `DECISIONS.phone` | Email only. |
| LinkedIn or other real profiles for schema `sameAs` | `src/config/site.ts` → `DECISIONS.sameAs` | None. |
| Keep "cancel anytime"? | `DECISIONS.cancelAnytime` | Shown, because the live pricing page says it. Must match checkout. |

## Needs Branden

| Item | Why |
|---|---|
| **Booking link for calls with Branden** (Calendly or similar): set it in `report-kit/config.json` → `booking_url` and in `src/config/site.ts` → `DECISIONS.bookingUrl`, so every report, email and site "Book a call" button uses it. | Reports and emails show "Book a call with Branden" in the plan options and the closing block. |
| **Report kit** (`report-kit/`): map the scanner's output to `schema/audit-report.schema.json`, render with `render.mjs --strict`, attach the PDF to the report email, and send the confirmation email from the same templates. Set the real mailing address in `report-kit/config.json`. | The new report and emails follow the evidence-first spec and the new brand. The current report shows an unapproved 0–100 score and urgency copy. |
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

## Deploy steps (Vercel)

The live site is hosted on Vercel today. This repo is ready for it: `vercel.json` carries the build settings, redirects, security headers, and CSP. No environment variables are needed, because the hostname-based config in `public/js/config.js` picks the right API.

1. **Staging first.** In Vercel, connect this GitHub repo (`codyalt7/Protect-My-Brand`) to the staging project behind `pmb-v2-staging.vercel.app`, or create one.
   - *Framework:* Astro.
   - *Build:* `npm run build`.
   - *Output:* `dist`.
   - *Node.js:* 22.x or newer (Astro 7 needs Node 22).
   - Staging posts to the **staging** Railway API, never loads ad tags, and sends `X-Robots-Tag: noindex`.
   - Any other preview URL runs in preview-only mode (no scans) unless Branden adds it to Turnstile and `config.js`.
2. **Test on staging.** Run one real staging scan to a test inbox, including the email-confirmation path and a failure and retry (brief §13.8). Also run `npm run build && npm run check:copy && npm test`; all must pass.
3. **Production.** Point the **existing production Vercel project** (the one serving `www.protectmybrand.com`) at this repo and production branch. Keep the domains exactly as they are:
   - apex → www 308;
   - HSTS;
   - `pmb@protectmybrand.com` mail DNS untouched.

   The new `vercel.json` replaces the old project's redirects and headers. Every old URL (`.html` pages, `/?access=scan`, `/dashboard.html`) is redirected.
4. **Rollback.** If anything is wrong after the switch, use Vercel's **Instant Rollback** to promote the previous production deployment (the old site). It takes seconds and needs no code change.
5. **After launch:**
   - submit `https://www.protectmybrand.com/sitemap.xml` in Search Console;
   - check the Google Ads conversion in Tag Assistant on one production scan, with permission;
   - watch coverage and 404s for 30 days.

## Checkout (Whop)

Checkout runs on **Whop** (decided 29 Nov 2026; it replaces Commas), not on this site. The site never collects payment details. It shows prices; the free audit leads to a quote, and the purchase happens on Whmas.

- [ ] Create each approved plan in Whop with the **same price and billing interval** the site shows:
  - Repair Intro: $498 every 29 days, setup by severity (this is the existing product; keep it);
  - all other ladder plans: billed monthly;
  - except Repair Private, Owner + Business and Crisis, which are invoiced from the written proposal or quote.
- [ ] Add setup-fee products where the site lists them:
  - Build: $1,500, $3,500, $7,500;
  - Repair Intro: from $2,500 for negatives on page one.
- [ ] Confirm Whop cancellation settings match "cancel anytime, no minimum term", and that Smart Retries and dunning emails are acceptable to counsel.
- [ ] **Audit report checkout and upsells:** follow [`report-kit/README.md`](../report-kit/README.md#checkout-and-upsell-setup-whop): plan links, Protect Managed as an order bump (or bundle links), the next-tier upsell, and the Repair Intro with-setup link.
- [ ] *Optional:* paste each plan's Whop checkout link into `checkoutUrl` in `src/data/pricing.ts`. The `/pricing` card then shows a "Start this plan" button, which fires a `checkout_click` event. With no links, the free audit stays the only call to action, as the brief intends.
- [ ] If Whop checkout is ever **embedded** (script or iframe) rather than linked, add its domains to the CSP in `vercel.json` in the same deploy. Plain links need no CSP change.
- [ ] Existing $498 subscribers keep their current Commas billing until they end or agree to move to Whop. Nothing on the site migrates them, and nobody is charged twice.

## Acceptance checklist (brief §11)

**Clarity and lean scope**
- ✅ Home has exactly six sections: hero + scan, four services, how it works, comparison module (method/limits line as fallback), five FAQs, final CTA.
- ✅ Main nav: Repair, Protect, Build, Crisis, About + "Get My Free Audit". Landers are off-nav with no main navigation.
- ✅ Word caps respected (lander H1 ≤ 12, opening ≤ 40, blocks ≤ 50). One brief H1 (doctors) was 14 words and was trimmed to 12.
- ✅ No empty pages in the sitemap or nav.

**Copy and compliance**
- ✅ Locked tagline word for word in the footer, the Home `<title>`, Home `og:title`, schema `slogan`, and `llms.txt`.
- ✅ The master brief hero, audit heading, and CTA are in place. The free-scan promise is word for word on Home, the free audit page, and every lander.
- ✅ No guarantees anywhere ("guarantee" appears only in negations; checked by `npm run check:copy`).
- ✅ Forbidden-word list clean (checked automatically).
- ✅ No invented reviews, logos, stats, or results. Placeholders are HTML comments, never fake content. Founder shows a monogram, not a stock photo.
- ✅ Only approved prices are published; Repair Intro is shown as $498 every 29 days, never "$498/mo".
- ⏳ Terms, Privacy, and Cookies drafted to match the tools on the site; counsel review pending.

**Design and quality**
- ✅ Mobile-first; no horizontal overflow at 360, 390, or 1280 px on any page; no text under 12 px (checked with Playwright).
- ✅ Self-hosted, subset Inter variable font (73 KB); no Google Fonts request.
- ✅ Home weighs about 135 KB raw (HTML + inline CSS + JS, excluding the font); the HTML is about 21 KB gzipped. Budget is 200 KB raw; `npm run build` prints the current figures.
- ✅ Branded 404, favicon (ICO + SVG), apple-touch-icon, new 1200×630 OG image.
- ✅ `prefers-reduced-motion` honored; motion is under 200 ms.

**SEO and AI**
- ✅ Unique titles, descriptions under 160 characters, self-canonicals on www, OG and Twitter tags on every indexable page.
- ✅ JSON-LD: Organization (every page), WebSite (Home), Service (4 service pages), FAQPage (Home, Repair/Protect/Build pages, audience pages, `/pricing`, landers), BreadcrumbList.
- ✅ `llms.txt`, `robots.txt`, XML sitemap (no thank-you, no 404).
- ✅ `/thank-you` is noindex (meta + `X-Robots-Tag` header). Staging host gets `X-Robots-Tag: noindex`.

**Scan flow and tracking** (verified with mocked APIs in `npm test`; real staging run pending)
- ✅ Same endpoints, same JSON payload (key order included), same Turnstile site key, same sessionStorage keys.
- ✅ Hero field pre-fills the form; `/?access=scan` works (Vercel redirect + client fallback); presence copy on Build, `/lp/local-business`, `/lp/contractors`, `/lp/get-on-google`.
- ✅ Two-step form, Turnstile, consent links, no card, no phone.
- ✅ Thank-you page has no fake timer and never claims the report was sent.
- ✅ Shared tracking snippet on every public page (production host only).
- ✅ The Google Ads conversion fires only when a scan is accepted, with `transaction_id` = `submission_id`. It does not fire on a confirmation-only response, on errors, or on staging or preview hosts.
- ✅ The ChatGPT pixel loads on every public page; its lead event follows the same rule with `event_id` = `submission_id`.
- GA4 events reach GA4 (G-6CE7KJJ7HL) through Tag Manager as `pmb_<name>`: `view_service`, `start_scan`, `scan_step_1`, `scan_reached_step_2` and `scan_check_failed` (8 Dec 2026, once per visitor; the failure's `reason` is error, timeout, script_blocked or blocked_submit, and shows in GA4 only once a `reason` parameter is added to the GTM event tag), `scan_submitted`, `scan_confirmed`, `book_call_click`, `compare_cta_click`, `checkout_click`, `private_apply_click`, `purchase_complete` (8 Dec 2026: on /welcome, where Commas sends every buyer after paying; once per session, with `plan`, `value` (day-one amount) and `currency`. To have Google Ads count sales, mark `pmb_purchase_complete` as a key event in GA4 and import it into Ads, and add `value` and `currency` parameters to the GTM event tag), `kickoff_call_click`. `booking_confirmed`, `phone_click`, `report_viewed`, and `outbound_social` need a booking tool, a phone number, report-email links, or social profiles first.
- ✅ CSP keeps both Railway hosts, Turnstile, the Google tags, and the ChatGPT pixel, and adds GA4.
- ✅ `/compare` uses only figures verified live on each provider's own site (29 Nov 2026), each with a source and date, and makes no disparaging claims.

**Migration**
- ✅ Every old URL in brief §10 has a permanent redirect, including the `.html` versions. `/pricing.html` → `/pricing` (the old `/pricing` redirect was removed when pricing went live).
- ⏳ Apex → www, HSTS: keep the current Vercel domain settings.
- ⏳ One staging end-to-end scan (Branden).
