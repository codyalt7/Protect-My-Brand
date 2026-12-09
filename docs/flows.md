# Backend flows: Vercel, Supabase, Inngest, Resend, Whop

**Status:** design, 29 Nov 2026. Nothing here is live yet. It is built in this repo once the accounts exist (see "Accounts and ownership").

**Principle:** Branden's scanner keeps doing the searching. This repo runs everything around it: payments, records, reports, emails and follow-ups.

```
site form ──> Railway scanner (Branden) ──> scan results ──> /api/scan-complete ──┐
                                                                                   ▼
Whop checkout ──> /api/whop ──> Inngest flows ──> Supabase (records, PDFs) ──> Resend (email)
booking tool ──> /api/booking ──┘
```

## Stack

| Job | Service | Notes |
|---|---|---|
| Site and webhook endpoints | **Vercel** | The site stays static. Webhooks are Vercel functions in a root `api/` folder, so the Astro build and its tests don't change. |
| Database and files | **Supabase** | Postgres with row-level security on every table; only the service role writes. Report PDFs go in a private bucket, shared through short-lived signed links. |
| Flows (multi-step, retries, waits) | **Inngest** | Durable steps: "wait 2 days, then follow up unless they bought". Connects to Vercel through one `/api/inngest` route. |
| Email | **Resend** | Report, confirmation, onboarding and follow-up email from `pmb@protectmybrand.com`. Its delivery and bounce events go to Supabase. Needs SPF, DKIM and DMARC records. |
| Payments | **Commas** | Back to Commas on 30 Nov 2026 (Cody). The Whop setup below (plans, webhook, `/api/whop-webhook`) is kept but switched off: `PAYMENT_PROVIDER` defaults to `commas`, so report and email checkout links come from `checkoutUrl` in `src/data/pricing.ts`. Set `PAYMENT_PROVIDER=whop` to use Whop again. |
| Search | **Railway scanner** | Unchanged until Branden agrees the new results hand-off (phase 3). |

## Commas (current, 30 Nov 2026)

- **Checkout links:** one Commas checkout link per plan, created in Branden's Commas account (`commas.com/checkout/<id>`) to match `src/data/pricing.ts`. They go into each plan's `checkoutUrl`. The site shows "Start this plan" buttons only for plans with a link, and only once Cody switches them on.
- **Links in place (8 Dec 2026; live, `DECISIONS.checkoutLive` is on).** Commas cannot edit a product's price, billing or redirect (API or dashboard), so on 8 Dec 2026 every plan got a new product, created with `node scripts/commas-create-products.mjs --create` (it reads `src/data/pricing.ts`, creates the product, reads it back and checks what the checkout page charges today and every 30 days). What changed from the 3 Dec set:
  - **Build Pro and Build Authority charge the setup together with the first month on day one** ($1,997 and $4,497), then $997 and $1,997 every 30 days. The 3 Dec products charged only the setup on day one and the first month on day 30, which did not match the site ("$997/mo, $1,000 setup").
  - **Every product sends the buyer to `/welcome?plan=<slug>` after paying** (`success_url`). The page records the sale once in GA4 (`purchase_complete`, GTM `pmb_purchase_complete`, with plan, day-one value and USD), so direct buyers from /pricing and /local count too.
  - Each product carries `metadata.plan` (the slug), echoed in webhooks as `api_metadata.data.plan`.
  | Plan | Link ID | Commas setting |
  |---|---|---|
  | Repair Intro | `mogwADOs8q0rgr8` | $497 every 30 days, no setup |
  | Repair Core | `npjZDbm5CNdyhqt` | $2,500 every 30 days, no setup |
  | Repair Plus | `p0lgrvN1gc5SX` | $3,750 every 30 days, no setup |
  | Repair Intensive | `qvmYRYB3InXdvivJ` | $5,625 every 30 days, no setup |
  | Build Starter | `wBvmmoKIVSPwAfs8` | $497 every 30 days, no setup |
  | Build Pro | `06PgGVrMEQyAJd` | $1,997 on day one ($1,000 setup + first month), then $997 every 30 days |
  | Build Authority | `jlNqY9gMotWrBiPCm` | $4,497 on day one ($2,500 setup + first month), then $1,997 every 30 days |
  | Protect Managed | `kmNZrWPKH3ewJpSu9` | $497 every 30 days, no setup |
  | Protect Plus | `mogQEz689njT9T3A` | $997 every 30 days, no setup |
  | Protect Executive | `npjrYTXNyXherh` | $1,497 every 30 days, no setup |
  | Get Found on Google + AI (`/local`) | `jlN2zxlxQR5Fz6` | $649 one-time |
  | Review & Reputation Management (`/local`) | `lnNOJtQvvddTBaexZ` | $299 every 30 days, no setup |
  **The 3 Dec 2026 products are kept, not deleted:** audit reports sent between 3 and 8 Dec link to them and they still take payments (their sales are named through `commas/products.json`, which keeps them). Their IDs: `z3rAqeew3DghpA7sa`, `DgXx6Zd9jaEenEHf`, `EjYyWqEIK3gv80`, `Gl1AKfvBm5b79Uy`, `Jo41KCi0dJFUR`, `KpgGGsujnMIlK1` (Build Pro, setup only on day one), `LqjGDhVQYsWVIs2` (Build Authority, same), `MrkXmgMMZbeT3wHl`, `NvlG2NTJAuULCrG8`, `OwmGR4PQRD6pZM`, `PxnGAY5zxKD0on`, `QyoXGlLKCmO1OcRht`.
  All links are `https://commas.com/checkout/<id>`. **Billing cycle:** Commas bills in days; "monthly" is every 30 days, and the site, terms and `llms.txt` say so. Owner + Business (from $4,497 a month) and Repair Private have no checkout link: they are quoted per case.
  **Old products (30 Nov 2026), archived 3 Dec 2026 (`DELETE /checkout-sessions/:id`; their links no longer take payments):** `Mr5qR41Hg3hgzK` Repair Intro ($498), `j3LRW5g8DztYiU1m`, `DgPNBHYKf6IoMa`, `ZLp4Eh92kObwLv`, `Kp5j8tAZUk8B379Z` (+$1,500 setup), `Rz5qw0iFBrvNBNaW` (+$3,500), `5D1pXXC67aa10Vll` (+$7,500), `v3DQLurjecuF6tg`, `EjGqmtLOCV56pr8BN`, `3AO648wdHbg2D5iCj`, `XJnL8pDuGEcJb` (Intro + $2,500 setup), all every 28 days, and `ZLmx88cglRCPY` (one-time $2,500 setup). None had a buyer. Two audit reports delivered before 3 Dec carry the old Repair Intensive link, which no longer works.
- **Purchase webhook (3 Dec 2026): `POST /api/commas-webhook`** (`lib/commas-webhook.mjs`). From the Commas API reference (commasdocs.com; API at `https://www.fanbasis.com/public-api`, key in the `x-api-key` header):
  - **Signing:** `x-webhook-signature` is the hex HMAC-SHA256 of the raw body, keyed with the subscription's `secret_key` (Vercel env `COMMAS_WEBHOOK_SECRET`). Bad or missing signature: 401.
  - **Envelope:** `{id, type, created_at, data}`; `id` is a UUID per delivery (dedupe key); amounts are in **dollars**. Test events from the "Test Webhook" endpoint are flat (no envelope): they are saved and nothing else happens. So are events whose buyer email is a reserved test domain (example.com and the like).
  - **At-most-once delivery:** Commas never retries a failed or slow delivery. The handler saves the event first, always answers 200 once the signature checks out, and sends one real-time alert if a purchase could not be processed. `scripts/commas-replay.mjs <id>` finishes it later.
  - **Unexpected format (8 Dec 2026):** no real Commas sale had arrived yet, so the live shape is unproven. A flat delivery (no envelope) counts as a test only if it looks like one (a reserved test address, a $0 amount, no buyer email, or `setup_check`). A flat one that looks like a real sale is saved, not acted on, and emailed to the team at once with the replay command.
  - **Purchase cross-check (8 Dec 2026, hourly, `lib/flows/commas-reconcile.mjs`):** compares Commas payments from the last 72 hours (`GET /checkout-sessions/transactions`) with `orders` by buyer email (within 36 hours of the payment). Any payment older than 20 minutes with no order is emailed to the team once, by transaction ID, amount and product (never the buyer's name or email). **Needs `COMMAS_API_KEY` in Vercel (Production)**; without it the check does nothing.
  - **What each event does:**
    | Event | Action |
    |---|---|
    | `payment.succeeded` (plan start or one-time) | person + order saved; `pmb/purchase.completed` (welcome email, GA4 purchase, Glitchy postback, Protect offer) with ID `commas-start-<subscription or payment>`, so a separately charged setup fee does not send a second welcome; one morning-report line per payment (setup fees marked) |
    | `payment.succeeded` with `auto_renew_count` > 0, `subscription.renewed` | order saved, one morning-report line marked renewal (the two events for the same payment share one line) |
    | `subscription.created` / `recovered` / `completed` | membership active / active / ended |
    | `subscription.canceled` | membership canceled; morning report |
    | `subscription.past_due` | membership past_due; one morning-report line per failed renewal (Commas retries the card and emails the customer itself) |
    | `refund.created`, `dispute.created`, `dispute.updated` | morning report (disputes show the response deadline) |
    | `payment.failed`, `payment.expired`, `payment.canceled`, `product.purchased` | saved only |
  - **Storage:** Commas IDs reuse the Whop columns with a `commas_` prefix (`orders.whop_payment_id`, `memberships.whop_membership_id`). The buyer's address, phone and custom checkout answers are not stored.
  - **Plan names:** `commas/products.json` maps Commas product IDs to plan names (`node scripts/commas-products.mjs --write` matches each product's checkout link (the API's `checkout_url`) to `checkoutUrl` in `src/data/pricing.ts` and flags price differences). Without a match, the Commas product title is used.
  - **Setup:** `node scripts/commas-webhook-setup.mjs --create` registers the webhook for all 12 event types used above and saves the secret straight into Vercel (never printed); then redeploy. `--test <id>` sends Commas' test event. The site needs the API key only for the hourly purchase cross-check (`COMMAS_API_KEY` in Vercel).
  - **Connected (3 Dec 2026):** subscription `39600`, active, all 12 event types; `COMMAS_WEBHOOK_SECRET` set in Vercel (Production, Preview) and production redeployed. The Commas API key is a network secret for `www.fanbasis.com` in the cloud environment (no env variable), so run these scripts with `NODE_USE_ENV_PROXY=1 COMMAS_API_KEY=proxy-injected` (Node's fetch ignores the proxy otherwise). Commas' test endpoint (`POST /webhook-subscriptions/:id/test`) answered 403 from its own load balancer from the cloud session, so the test event was not delivered from there.
  - **Attribution:** checkout links made in the Commas dashboard carry no metadata, so a purchase is tied to its audit, affiliate click and price-test visit by the buyer's email.

## Whop: what the official SDK confirms (`@whop/sdk` 2.8.1)

docs.whop.com is blocked by this environment's network, so these facts come from the official package's reference and types.

- **Per-report checkout links.**
  - `checkoutConfigurations.create` makes a checkout with its own `purchase_url`.
  - Its `metadata` is "copied to payments and memberships", so a purchase comes back tagged with the report ID and the plan.
  - Its `redirect_url` sends the buyer to our own page after checkout.
- **Billing every 29 days and setup fees.**
  - A variant (plan) has `billing_period` in days, so Repair Intro bills every 29 days.
  - A variant has a `renewal_price` (each period) and an `initial_price`, which Whop charges **on top of** the first period (`initial_price_due` = `initial_price` + `renewal_price`). So `initial_price` is the setup fee alone: $2,500 setup + $498 = $2,998 first, then $498 every 29 days.
  - Found in the sandbox test purchase on 30 Nov 2026: Repair Intro charged $996 because the setup field held the full first charge. Fixed in `sync-plans.mjs`, which now also stops if Whop's checkout amount differs from ours.
- **Webhooks.**
  - Signed with the Standard Webhooks scheme (`webhook-id`, `webhook-timestamp` and `webhook-signature` headers), using a secret that starts with `ws_`.
  - Verify the raw body with `unwrapWebhook(rawBody, { headers, key })` from `@whop/sdk`.
  - Events we use: `payment.succeeded`, `payment.failed`, `membership.activated`, `membership.deactivated`, `membership.cancel_at_period_end_changed`, `refund.created`, `dispute.created`, `invoice.past_due`.
- **No order bumps or one-click upsells in the API.** We handle upsells ourselves: the report's plan options (next tier, Protect add-on) and a post-purchase email with its own checkout link.

## Whop plans (created 29 Nov 2026, sandbox)

`npm run whop:sync` creates the Whop products and plans from the public plan list (`dist/plans.json`, built from `src/data/pricing.ts`), then writes `whop/plans.<env>.json` with each plan's ID and checkout link. It is safe to run again: it creates only what is missing.

- It defaults to the sandbox. Live Whop needs `--production` and `WHOP_CONFIRM_PRODUCTION=yes`.
- Sandbox account: "Protect My Brand" (`biz_s4gImbLfLreMC3`). It has three products (Repair, Build, Protect) and 11 plans:
  - Repair Intro, $498 every 29 days;
  - a hidden "Repair Intro + setup", $2,998 first, then $498 every 29 days;
  - Repair Core, Plus and Intensive;
  - Build Starter, Pro and Authority, with the setup fee in the first charge;
  - Protect Managed, Plus and Executive.
- Repair Private, Owner + Business and Crisis are priced per case, so they get per-case checkout links instead.
- "Monthly" is a 30-day billing period in Whop.
- Node's built-in `fetch` ignores the proxy, so run these scripts with `NODE_USE_ENV_PROXY=1`; the npm script sets it.

## Payment webhook (built 29 Nov 2026)

`api/whop-webhook.mjs` is a Vercel function at `POST /api/whop-webhook`; the logic is in `lib/whop-webhook.mjs`. It works in this order:

1. Verifies Whop's signature with `unwrapWebhook` from `@whop/sdk/helpers`. An unsigned delivery gets a 401.
2. Skips deliveries already processed (`webhook_events`).
3. Saves the customer (`people`, by email), the order (`orders`, by `whop_payment_id`, with the plan name from `whop/plans.<env>.json`, and the audit when the checkout metadata carries `report_id`) and memberships (`memberships`, by `whop_membership_id`).
4. Hands the event to Inngest, using the delivery ID as the event ID: `pmb/purchase.completed`, `pmb/payment.failed`, `pmb/payment.refunded`, `pmb/payment.disputed` or `pmb/membership.canceling`.
5. Records the delivery last. If anything fails, it returns a 500, Whop retries, and every write is an upsert, so the retry is safe.

**Checks**
- `npm run test:flows` (offline): signatures, duplicates, retries, status changes.
- `npm run flows:live-check`: one signed test payment through the real Supabase project, then deletes what it created. Passed on 29 Nov 2026.

**Vercel environment variables** (the Preview environment first):

| Variable | Value |
|---|---|
| `SUPABASE_URL` | `https://dlpovwfuwfriydznwajk.supabase.co` |
| `SUPABASE_SECRET_KEY` | the `sb_secret_` key |
| `WHOP_ENVIRONMENT` | `sandbox` (Preview); `production` at launch |
| `WHOP_WEBHOOK_SECRET` | the `ws_` secret Whop shows when the webhook is created |
| `INNGEST_EVENT_KEY` | optional until the email flows are live |

`vercel.json` ships `whop/*.json` with the function (`includeFiles`), so it can name the plan from the Whop plan ID.

**Vercel (set up 30 Nov 2026).** Everything is in the **Condy Capital** team (Cody is an Owner).
- **Live site:** project `pmb-v2-staging` serves `www.protectmybrand.com`. It deploys Branden's `condy-capital/pmb-frontend` from `main`. DNS for protectmybrand.com is on Vercel DNS. We don't change this project.
- **New site:** project `protect-my-brand-v2`, connected to this repo. Its production branch is this branch, the repo's only one. Every push deploys to `https://protect-my-brand-v2.vercel.app`, which is public but marked noindex, as all `*.vercel.app` hosts are. The scan form stays in preview-only mode there.
- Environment variables set: `SUPABASE_URL`, `WHOP_ENVIRONMENT=sandbox`. `SUPABASE_SECRET_KEY` (pasted by Cody in Vercel; we never see it) and `WHOP_WEBHOOK_SECRET` are set too.
- Whop sandbox webhook `hook_wfHuTfGukM4DV` posts to `https://protect-my-brand-v2.vercel.app/api/whop-webhook` (created 30 Nov 2026 with `npm run whop:webhook -- --url <url>`, which also saves `WHOP_WEBHOOK_SECRET` in Vercel without printing it). For live Whop, run it again with `--production` and `WHOP_CONFIRM_PRODUCTION=yes`.
- **End-to-end check, 30 Nov 2026:** Whop's signed test events (`payment.succeeded`, `membership.activated`, `refund.created`) reached the live endpoint, passed the signature check, and were saved in Supabase: an order, a membership, then the order marked refunded. The test rows were deleted afterwards.
- **Real sandbox checkout, 30 Nov 2026 (Repair Intro, test card):** Whop sent `membership.activated` and `payment.succeeded`; Supabase got the customer, an order named "Repair Intro" and an active membership. Cancelling the membership at period end arrived as `membership.updated` and was saved. The charge was $996 instead of $498, which exposed the setup-fee bug above, since fixed. The test membership is cancelled in the sandbox and its rows were deleted.
- `SUPABASE_SECRET_KEY` is set for Production only. That is enough while this branch is the project's production branch; add Preview too if preview branches need the database.
- Deployment-specific preview links are behind Vercel login. Our checks use a "Protection Bypass for Automation" secret; the main `protect-my-brand-v2.vercel.app` address doesn't need it.

**Register the webhook in Whop** once a preview URL exists: `https://<preview>/api/whop-webhook` for `payment.succeeded`, `payment.failed`, `refund.created`, `dispute.created`, `membership.activated` and `membership.updated`.

## Scanner (Branden's backend)

- Runs on Railway (production and staging services). The site calls it directly from the browser, as before.
- `POST /public/free-scan` starts the scan at once and returns `request_id` and `scan_session_token`; there is no separate confirmation email. Our form still handles a confirmation step if one comes back.
- The scanner sends its own report email from `pmb@protectmybrand.com` through its own Resend account, which is why our flows send from `mail.protectmybrand.com`.
- The field-by-field gap between what the scanner produces and `report-kit/SCANNER-FIELDS.md` was shared with Branden privately (30 Nov 2026). This repo is public, so details of the private backend stay out of it.

## Flows (built 30 Nov 2026)

Code: `lib/flows/` (functions, emails, copy), `api/lead.mjs`, `api/inngest.mjs`, `api/unsubscribe.mjs`. Offline checks: `npm run test:flows`.

| # | Flow | Trigger | What happens | Status |
|---|---|---|---|---|
| 1 | **Audit requested** | The form posts a copy of each accepted scan request to `/api/lead`. Stored only after the scanner confirms the scan session (`GET /public/free-scan/session`), so forged posts are refused | Saves the person and an `audits` row, then `pmb/lead.created` → emails on day 1 ("what to look at first"), day 3 (personal: what can be removed and what can't; business: what customers see) and day 7 (last note). Stops on a purchase, a booking, an unsubscribe, or our own report email (`pmb/report.sent`) | Live |
| 2 | **Purchase** | `pmb/purchase.completed` from the Whop webhook (new purchases only; renewals are skipped) | Alert to the team, welcome email (what happens next, kickoff call), then on day 3 the Protect Managed offer with its Whop checkout link, if the plan offers Protect and they don't already have it | Live (welcome email checked 30 Nov) |
| 3 | **Payment failed** | `pmb/payment.failed` | Email with Whop's card-update link (`recovery_url`), plus an alert | Live |
| 4 | **Refund, dispute, cancellation** | `pmb/payment.refunded`, `pmb/payment.disputed`, `pmb/membership.canceling` | Alert to the team with plan, customer and amount | Live |
| 5 | **Booking** | A booking-tool webhook | Stops follow-ups (`pmb/booking.created`), sends Branden the audit before the call | Waiting on Branden's booking tool |
| 6 | **Report delivery** | The scanner posts a finished report, signed, to `/api/scan-complete` ([`report-kit/HANDOFF.md`](../report-kit/HANDOFF.md)) | Validate, score, pick the plan, render, store privately (`/api/report?t=…`), fill in Whop checkout links, send the report email, stop the audit follow-ups, then day 2 (questions? book a call) and day 5 (recommended plan with checkout) | Live and tested 30 Nov with a signed sample report. Waiting on the scanner to send real reports |

**Live check, 30 Nov 2026:** Inngest connected through its Vercel integration. For now it's in the Clickless Inngest organization, as its own app `protect-my-brand`; it can move later by swapping the two keys. A real sandbox purchase of Repair Intro ($498) produced the order, the membership and the welcome email, which arrived in Cody's inbox within a minute. Cancelling it was recorded too. Test rows were deleted afterwards. The integration had also added keys to Branden's `pmb-v2-staging` project; those were removed the same day, and its project access should stay limited to `protect-my-brand-v2`.

**Email rules**
- Sent through Resend from `Protect My Brand <pmb@mail.protectmybrand.com>`, replies to `pmb@protectmybrand.com`. `mail.protectmybrand.com` was verified on 30 Nov 2026 (DNS on Vercel). The root domain's Resend records belong to the scanner's own account and are left alone.
- **Marketing** emails (lead follow-ups, Protect offer) carry a signed unsubscribe link and one-click unsubscribe headers, and are **not sent until the mailing address is set** (`PHYSICAL_ADDRESS` in Vercel, or `physical_address` in `report-kit/config.json`). Transactional emails (welcome, payment failed) send without it.
- Copy lives in `lib/flows/messages.mjs`. The checks refuse banned phrases (fake deadlines, guarantees, removal promises), unescaped names and non-https links. Previews: `report-kit/out/flow-emails/` (not committed).

**Vercel environment variables for the flows** (set unless noted): `RESEND_API_KEY` (sending-only key for mail.protectmybrand.com), `UNSUBSCRIBE_SECRET`, `EMAIL_FROM`, `SITE_URL` (`https://protect-my-brand-v2.vercel.app` until launch, then `https://www.protectmybrand.com`), `SCAN_HANDOFF_SECRET` (shared with the scanner). `INNGEST_SIGNING_KEY` and `INNGEST_EVENT_KEY` are set (Production). `ALERT_EMAIL` and `PHYSICAL_ADDRESS` are set (30 Nov 2026; the address is also in `report-kit/config.json`). Still needed: `BOOKING_URL`.

## Data model (Supabase)

The first migration is in [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql):
- `people`: email, name, consent and unsubscribe;
- `audits`: one per scan, with the report-kit JSON, the scores, the recommended plan and the rule;
- `reports`: PDF storage path, sent time;
- `checkout_links`: Whop checkout configuration ID, URL, plan, audit;
- `orders`: Whop payment ID, amount, plan, status;
- `memberships`: Whop membership ID, status, renewal;
- `email_events`: Resend message ID, type, status;
- `bookings`;
- `webhook_events`: raw webhook ID and type, to drop duplicate deliveries.

## Accounts and ownership

Use one **Protect My Brand** organization or team per service. It can be created from an existing login (the Clickless accounts are fine as logins), but it must be **separate from Clickless**: its own billing, its own data and its own members.

| Service | Who creates it | Why |
|---|---|---|
| **Whop** | Whoever is authorized for Protect My Brand LLC's bank account (Branden, if he is the owner) | Payouts and identity checks are tied to the business. Add Cody as an admin. |
| **Vercel** | Keep the existing project that serves protectmybrand.com | The domain and rollback history are attached to it. The owner adds Cody, and this repo is connected to it. |
| **Supabase, Inngest, Resend** | Either of you, as a new "Protect My Brand" organization | Invite the other as an owner. Use the company email, not a personal one. |
| **DNS** (protectmybrand.com) | Whoever holds the domain | Needed for the Resend records and the Vercel domain. |

**Keys**
- I request each key through a secure form; they are never pasted in chat.
- Production keys live only in Vercel environment variables: `WHOP_API_KEY`, `WHOP_WEBHOOK_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`, `RESEND_API_KEY`.

**Legal:** the privacy policy must list the new processors (Whop, Supabase, Inngest, Resend and Vercel) before launch. Counsel to review.

## Build order

1. Vercel connected; preview deployments on this branch.
2. The Supabase schema applied.
3. Whop products and plans (matching `src/data/pricing.ts`), the webhook endpoint, and the purchase flow.
4. Resend domain, then the onboarding and follow-up flows.
5. Report delivery with Branden (phase 3).

**Registering flows (2 Dec 2026):** a new Inngest function does nothing until the app is registered again: its events are accepted and dropped. The corrected-report email was missed this way. `.github/workflows/inngest-sync.yml` runs `PUT https://www.protectmybrand.com/api/inngest` 2, 4 and 6 minutes after every push to the production branch (Vercel sends this repo no deployment events). By hand: `curl -X PUT https://www.protectmybrand.com/api/inngest` (expects `"Successfully registered"`).

**What reaches the team inbox (2 and 3 Dec 2026, Cody):** only problems that hit a real customer are emailed when they happen: an audit not delivered after 12 minutes (well past the 5-minute promise), 35 minutes or 2 hours, a report refused or missing data, the scanner out of retries, the AI step failing, the daily spending cap, a missed delivery time, or the scanner switched off. The daily check (a re-run of a known audit) is reported in the morning report only, pass or fail. Everything else goes in the **morning report**, emailed at 7:00 AM Eastern (Inngest function `morning-report`, `lib/flows/morning-report.mjs`):
- audits in the last 24 hours (requested, delivered, median and slowest time to the customer, any not delivered yet, scores, plans recommended, corrected reports, "None of these are me" answers, held audits);
- scanner errors (already emailed) and whether the daily check passed;
- purchases with the total, failed payments, refunds, disputes and cancellations;
- calls booked.

Purchases, billing events and scanner notices are logged in `webhook_events` (source `ops` or `scanner`) for the report. Commas purchases are recorded since 3 Dec 2026 (the webhook is registered and `COMMAS_WEBHOOK_SECRET` is set). **Not connected yet:** Calendly bookings. The report says so until `CALENDLY_WEBHOOK_CONNECTED` is set.

**Affiliate tracking (Glitchy, 2 Dec 2026):** `lib/flows/affiliate.mjs`.
1. A partner link lands on any page of the site with `?sub1=&sub2=&sub3=&sub4=` (affiliate id, offer id, transaction id, source). `public/js/site.js` keeps them in the visitor's browser for 30 days; the newest link wins; values outside `A-Z a-z 0-9 . _ ~ : @ -` are ignored.
2. The free audit request sends them to `/api/lead`, which saves them with the visitor's email (`webhook_events`, source `affiliate`, type `lead`).
3. A new purchase by that email within 30 days (`pmb/purchase.completed`, not renewals) calls Glitchy's postback once per payment, filling `{sub1}`-`{sub4}` and `{payout_amount}` (the sale amount in dollars, e.g. `997.00`). A failed call is retried by Inngest; it is never sent twice. The morning report lists affiliate sales and any failed postback.

The postback URL with its security token is the Vercel environment variable **`GLITCHY_POSTBACK_URL`** (Production), the full URL Glitchy gave, placeholders included. It is never committed: this repository is public. Without it nothing is sent. `AFFILIATE_ATTRIBUTION_DAYS` changes the 30-day window.

Purchases reach step 3 through the purchase webhook: Commas (connected 3 Dec 2026); Whop is switched off.

**Price test (3 Dec 2026):** `lib/experiments.mjs`, `lib/flows/experiments.mjs`, `/api/exp`. Visits to the six ad landers are stored as `webhook_events` (source `experiment`, type `view`, payload: test, version, path; no identifier, no IP); audit requests carry the version (type `lead`, with the email so purchases can be matched). The morning report's PRICE TEST section shows visits, audits and purchases per version since the start.

