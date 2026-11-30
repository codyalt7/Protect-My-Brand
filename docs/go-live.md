# Go-live plan

Written 29 Nov 2026. Three stages. The site can launch today, because the form sends exactly what the live site sends. Payments and email flows come next. The scanner hand-off comes last, because it needs Branden.

## Launched: 30 Nov 2026

`www.protectmybrand.com` and `protectmybrand.com` (308 to www) moved from Branden's Vercel project `pmb-v2-staging` to `protect-my-brand-v2` (Condy Capital team), on Cody's go.

**Checked live:**
- Every key page returns 200, and HSTS is on. `www` sends no noindex.
- Old `.html` and service URLs land on their new pages.
- The scan form points at the production Railway scanner, with the Turnstile site key and `/api/lead`.
- The CSP allows Turnstile, the scanner and Google tags.
- `robots.txt`, the sitemap, `llms.txt`, `llms-full.txt` and the IndexNow key are served. IndexNow accepted 25 URLs (HTTP 202).
- `SITE_URL` is `https://www.protectmybrand.com`.

**Rollback (about a minute):** move both domains back with Vercel's "move project domain" API, `POST /v1/projects/protect-my-brand-v2/domains/www.protectmybrand.com/move` with `{"projectId": "prj_XEUIbaAmBTrPMxEiKBeF9RXK8pOL"}`, and the same for `protectmybrand.com` (redirect to www, 308). Branden's old site is still deployed on that project. Or use Vercel → project → Settings → Domains.

**Still to do:**
- Submit the sitemap in Search Console.
- Import the site into Bing Webmaster Tools.
- Run one real scan on the live site (Cody).
- Turn on the buy buttons once Commas payouts are verified (`DECISIONS.checkoutLive`).

## Stage 1: new site live (same day, about 20 minutes)

The site needs no environment variables or keys. All of its config is in the repo.

| # | Step | Where |
|---|---|---|
| 1 | Done 30 Nov: Vercel project `protect-my-brand-v2` (Condy Capital team) builds this repo at `protect-my-brand-v2.vercel.app`. The live domain sits on Branden's project `pmb-v2-staging`. At launch, either move `protectmybrand.com` and `www` to the new project, or connect this repo to the old one; moving keeps Branden's project untouched as a fallback | Vercel |
| 2 | Build settings: Framework **Astro**, Build command `npm run build`, Output directory `dist`, Node.js **22.x** | Vercel → Settings → Build & Deployment |
| 3 | Vercel builds a **preview** of branch `claude/clever-pascal-3rdojz`. Review it on a phone and a desktop. On preview links the audit form shows a "preview only" message and tags stay off; that is by design | Vercel → Deployments |
| 4 | On that deployment, choose **Promote to Production**. protectmybrand.com switches to the new site. The old site stays one click away under Instant Rollback | Vercel |
| 5 | Run one real scan on protectmybrand.com (with permission) and confirm the report email arrives. Check that the Google Ads and ChatGPT tags load and that a few old URLs redirect | Live site |
| 6 | Submit `https://www.protectmybrand.com/sitemap.xml` in Google Search Console | Search Console |
| 7 | Set the production branch (e.g. `main`), so future merges deploy automatically | Vercel → Settings → Git |

Can follow after launch: Branden's booking link (until then, "Book a call" opens an email), the GA4 ID, the Whop plan links (until then, "Start this plan" buttons stay hidden), and counsel's review of the legal pages. Launching before counsel's review is Cody's call.

## Stage 2: payments and email flows (1–2 weeks after the accounts exist)

| # | Step | Who |
|---|---|---|
| 1 | Whop company for Protect My Brand LLC, with Cody as an admin | Whoever controls the LLC's bank account |
| 2 | Supabase, Inngest and Resend organizations named "Protect My Brand" | Cody or Branden |
| 3 | DNS records for Resend on protectmybrand.com (SPF, DKIM, DMARC) | Whoever holds the domain |
| 4 | Keys entered through secure forms, then stored in Vercel's environment variables | Cody |
| 5 | Build: Whop plans and webhook, then the purchase flow, the follow-up emails and the booking and billing flows ([`flows.md`](flows.md)) | Claude |
| 6 | Test end to end with a low-price test plan, then switch the real plan links on | Claude, Cody |
| 7 | Mailing address for the email footer (`report-kit/config.json`) | Cody |

## Stage 3: scanner wired to the new report (with Branden)

| # | Step | Who |
|---|---|---|
| 1 | Read [`report-kit/SCANNER-FIELDS.md`](../report-kit/SCANNER-FIELDS.md) (the PDF version has been sent) | Branden |
| 2 | Send one staging test subject as JSON; Claude checks it with `render.mjs --strict` and lists what's missing | Branden, Claude |
| 3 | Add the per-result fields, evidence links and removal labels | Branden |
| 4 | Add coverage, presence and Business Profile | Branden |
| 5 | Switch delivery: the scanner posts the JSON to `/api/scan-complete`; our flow renders, stores and emails the report | Branden, Claude |
| 6 | Compare old and new reports for the same test subjects; check counts, links, same-name exclusions and clean cases | Branden, Claude |
| 7 | Cut over. The old report email turns off | Cody approves |

## Rules that stay in force throughout

- No production scan without permission.
- No change to the scanner's request format without Branden.
- No secrets in browser code.
- Nothing about a person's findings is sent to ad or analytics tools.
