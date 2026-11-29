# Go-live plan

Written 29 Nov 2026. Three stages. The site can launch first, because the form sends exactly what the live site sends today. Payments and email flows come next. The scanner hand-off comes last, because it needs Branden.

## Stage 1: new site live (about a week)

| # | Step | Who |
|---|---|---|
| 1 | Add Cody to the Vercel project that serves protectmybrand.com, and connect this GitHub repo to it | Owner of the Vercel project |
| 2 | Deploy this branch as a preview; review every page on a phone and a desktop | Claude, then Cody |
| 3 | Run one staging scan from the preview: the form reaches the scanner and the report email arrives | Branden |
| 4 | Booking link for calls with Branden (`bookingUrl`), GA4 ID (optional) | Cody, Branden |
| 5 | Counsel reviews the Privacy Policy and Terms (they now name Whop, and still note older Commas plans) | Counsel |
| 6 | Merge to the production branch; Vercel deploys. Instant Rollback stays ready | Cody approves, Claude merges |
| 7 | After launch: one real scan with permission, conversion tags firing, sitemap submitted in Search Console | Cody, Branden, Claude |

What isn't needed for stage 1: Whop links (without them, "Start this plan" buttons stay hidden), Supabase, and Resend.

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
