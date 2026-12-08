# ProtectMyBrand: website build and product roadmap

**Internal.** Built from four documents:
- the build brief ([`build-brief.md`](build-brief.md));
- the Final Handoff ([`final-handoff.md`](final-handoff.md), which includes the master brief);
- the Competitive Intelligence & Product Strategy Update ([`competitive-strategy-update.md`](competitive-strategy-update.md));
- the Comparison & Pricing Handoff ([`comparison-pricing-handoff.md`](comparison-pricing-handoff.md)).

Nothing in Track B is on the public site. In Track C, only the approved price ladder is published (Repair, Build, Protect Managed, Owner + Business, Crisis). The website sells only confirmed services; the roadmap stays internal.

**Objective:** a premium, technology-enabled Reputation Intelligence company with managed execution, serving individuals, business owners, businesses, and enterprises. The **Free Digital Presence & Reputation Audit** is the flagship acquisition product, and the existing working scanner is its engine.

## The strategy (Cody, 29 Nov 2026)

| Stage | Strategy | What it means in practice | Public site today | Roadmap items |
|---|---|---|---|---|
| 1. **Acquire** | Through genuinely valuable free intelligence audits | Real search results, verified findings, a clear path forward. Evidence before payment. | ✅ Home audit block, `/free-scan`, 10 landers, homepage comparison | B1–B6, B11, B13; inbound and outbound acquisition |
| 2. **Monetize** | Through Build, Repair, Protect and Crisis | Each finding routes to a scoped service, with any quote after the findings | ✅ Four service pages, routing table, approved prices on `/pricing` and the service pages | Whop checkout setup; Protect setup fee (`PRICING` `OPS`) |
| 3. **Retain** | Through recurring intelligence and monitoring | Protect plans, monthly scorecards, change over time | ✅ Protect page (managed monitoring) | B7 AI capture, B9 historical snapshots, Protect software tiers (`INFRA`, `API`) |
| 4. **Expand** | Through Private Client and Enterprise | Scoped personal advisory; multi-brand and executive programs | ❌ Not published until scope is confirmed | Private Client, Enterprise readiness (`OPS`, `LEGAL`, `INFRA`) |
| 5. **Scale** | Through proprietary technology, white-label reports and API access | The audit engine as a product for agencies, PR and law firms | ❌ Not marketed until validated | Dashboard, white-label, API (`INFRA`, `API`, `LEGAL`, `PRICING`) |

The website sells only what is live (stages 1–3). Stages 4–5 stay internal until their scope, operations, security, and economics are validated.

**Flags used below:**

| Flag | Needs |
|---|---|
| `INFRA` | New infrastructure (storage, jobs, dashboards, security controls) |
| `API` | New provider or API integration, or a change to the scanner's API contract |
| `PRICING` | Cody's price approval, with defined deliverables and margin check |
| `OPS` | Operational resources: people, fulfillment capacity, SLAs |
| `LEGAL` | Counsel review (privacy, outreach, minors, professional rules) |
| `BRANDEN` | Backend owner must confirm or build it |

---

## Track A. Website: implemented now (this repo)

The site keeps the following unchanged:
- **Brand:** the approved logo option 1, the navy, blue, slate and white identity, and the six-section homepage.
- **Tagline:** the locked metadata tagline.
- **Scanner:** the existing Railway scanner, with its API contract, Turnstile, email confirmation, and conversion deduplication.
- **Compliance and plumbing:** consent, SEO, redirects, and staging-only testing.

| Item | Status | Source |
|---|---|---|
| Hero "Be Found. Be Trusted. Be Protected.", positioning line, audit block with "Get My Free Audit" and the exact free-scan promise | ✅ Live in build | Master brief §01, §04 |
| Audit support line "Real search results. Verified findings. A clear path forward." | ✅ Home audit block and `/free-scan` | Final Handoff §08; Strategy Update §02 |
| Customer audit copy: "Discover your actual search results, articles, reviews, reputation risks and opportunities…" | ✅ `/free-scan` and the audit form | Final Handoff §08 |
| Evidence-first sample report on Home, Build, and the audience pages. It is labeled as a sample and shows: audit type and search context; counts that reconcile; positive, neutral, and negative findings; a same-name "not you" result; "none found within checked scope"; and routing with reasons. | ✅ | Final Handoff §08–09 |
| Routing on `/free-scan`, all five rules: harmful → Repair; clean and strong → no action or optional Protect; thin → Build; urgent → Crisis; unresolved identity → clarify first | ✅ | Strategy Update §04 |
| Clean-audit limits: "nothing identified within the searches performed is not proof nothing exists" | ✅ `/free-scan`, thank-you | Final Handoff §08 |
| Audience pages `/individuals` and `/businesses`. They describe only what the current audit covers; AI, impersonation, and privacy checks are not listed for the audit. | ✅ | Final Handoff §09; Strategy Update §02 |
| Personal / business / both **selector** | ⏸ Built but **off** (`DECISIONS.auditPathSelector`). Launch is the existing single-subject scan with a rebranded UI. | Strategy Update §04 |
| The "Audit path:" line in the intake notes | ⏸ Built but **off** (`notePathInIntake`). The payload is identical to the live site's. | Final Handoff §06, §09 |
| Presence-audit copy and notes prefill on Build, `/lp/local-business`, `/lp/get-on-google`, `/lp/contractors` | ✅ Same endpoint and payload | Build brief §4.6 |
| `/lp/contractors`: roofing, HVAC, plumbing and contractors, the top outbound Build segment. One audience. | ✅ No outreach is sent | Strategy Update §07 |
| **Homepage comparison module:** "More than reputation management." ProtectMyBrand vs Traditional ORM focus vs Local SEO focus, by service focus. Not named firms, and not a claim that anyone lacks something. Unready rows (AI search intelligence) are hidden. It sits in section 4, after How it works. | ✅ Live in build | Comparison & Pricing Handoff §01 |
| **`/compare` provider table:** 7 providers verified live on 29 Nov 2026, each claim with its source, date, scope and approval. BrandYourself was left off by Cody (29 Nov 2026); any unverified row stays unpublished. Reviewed quarterly. | ✅ Published; linked from the module and the footer | Comparison & Pricing Handoff §02–03 |
| **`/pricing` page:** setup next to monthly, cadence, minimum term, cancellation and scope. Repair Intro $498 every 29 days is highlighted; a "Which one do you need?" guide; the approved ladder for Repair, Build and Protect; Repair Private by application; Owner + Business; Crisis as a custom proposal | ✅ Live (Cody approved 29 Nov 2026). Private Client and Enterprise held by their release gate; software tiers are future | Comparison & Pricing Handoff §04 |
| `/compare` rebuilt as a sourced benchmark of deliverables. "Unknown" means unconfirmed, not absent. There are no superiority claims, and prices appear only with their stated scope. | ✅ Published. Rows with an unverified, unapproved or 90-day-old claim are hidden. If fewer than ProtectMyBrand plus two providers remain, the page unpublishes itself; the build never fails on dates. | Final Handoff §10 |
| ~~Pricing hidden everywhere~~ | Superseded 29 Nov 2026: approved prices are live; Repair Intro $498 every 29 days is highlighted | Master brief §06; Strategy Update §05 |
| `/enterprise`, `/private-client`, reputation score, AI or combined audits, software tiers | ❌ Not built. `check:copy` fails on an `/enterprise` or `/private-client` page, held plan names and prices, or "reputation score" on Home. AI and combined-audit claims are checked by review. | Strategy Update §02, §06 |
| Privacy: no names or findings in analytics or ad payloads | ✅ Events carry only page, variant, path context, and submission ID. The name is never in a URL. | Final Handoff §10 |

## Track B. Backend development (Branden)

The order follows Strategy Update §09: first preserve and restyle the working report, then validate presence and business coverage, then add the expansions once they are tested.

| # | Work | Flags | Notes |
|---|---|---|---|
| B0 | **Report kit built** (`report-kit/`): JSON schema for the 10-section contract, branded PDF report, report and confirmation emails, renderer with validation. Counts are computed from evidence; the score stays hidden until approved. Branden maps the scanner output to `schema/audit-report.schema.json`. | `BRANDEN` | ✅ Built 29 Nov 2026 with fictional samples. Needs: the mailing address, the sending provider, and a staging run on real output. |
| B1 | **Inventory the current report.** Get a consented staging example and map every field against the 10-section report contract: executive summary, Google search, media analysis, identity verification, digital presence, Business Profile, AI, owner/company, action plan, engagement. | `BRANDEN` | Gate for everything below. The website copy about links, positions, and positive or neutral findings waits on this. |
| B2 | Add the evidence fields to every finding where missing: title, URL, publisher, query and observed rank, publish date, capture time, match status, classification, factual summary, impact, and recommended action. Say "No negative results identified within the searches performed" when that is true. Distinguish *not found*, *not checked*, and *confirmed absent*. | `BRANDEN` `INFRA` | Never invent ranks, dates, counts, or articles. Keep allegations separate from established facts. |
| B3 | Add positive and neutral results if the report only shows negatives, with counts that reconcile with the evidence | `BRANDEN` | Positive and neutral findings matter as much as negative ones |
| B4 | **Business subject support.** Confirm the scanner handles business names, plus the age field rule for business subjects. | `BRANDEN` `LEGAL` | The existing contract keeps `age_range` required until approved |
| B5 | **Personal / business / both selector.** Turn on `auditPathSelector` (and `notePathInIntake`, or a versioned field) only once the backend reads it. | `BRANDEN` `API` | "Both" needs authorization for each subject and separate evidence sets. Until then, run two separate audits. |
| B6 | Business presence checks: directories, consistency, reviews, and Business Profile status (missing / unclaimed only if verified / incomplete / duplicate / unknown), with an eligibility check before any setup recommendation | `API` `BRANDEN` | Use authorized APIs within provider terms. Never infer ownership from absence. |
| B7 | **AI intelligence capture.** Record prompt, model, timestamp, answer, citations, and repeat runs. Keep AI reputation (questions about the named subject) separate from AI discoverability (category and location recommendations). | `API` `INFRA` `PRICING` | Not advertised in the audit until it is built and tested. Protect's managed AI-answer monitoring is a separate, already-approved service line. |
| B8 | Owner/company combined reports: two authorized subjects with separate findings, connected only by verified relationships | `API` `INFRA` `LEGAL` | Do not change the API payload unilaterally |
| B9 | Historical snapshots and change comparison (longitudinal intelligence) | `INFRA` | This is what makes the Protect subscriptions possible |
| B10 | ✅ **Approved v1.0 by Cody, 29 Nov 2026** ([`report-kit/SCORING.md`](../report-kit/SCORING.md)), computed by the report kit. Was: PMB Reputation Score. Document the weights, denominators, missing-data rules, confidence, and applicability, and separate visibility from risk. | `BRANDEN` `LEGAL` | Optional and secondary. Never penalize someone for being absent online, or a person for business-only metrics. |
| B11 | Confirmation-link flow: tell the site where the link lands so the lead conversion can fire there (or server-side) after the scan actually starts | `BRANDEN` | Today the conversion fires only on an accepted scan from the form |
| B12 | Real scan status for `/thank-you` (`thankYouStatusPolling`) | `BRANDEN` | Code ready, off |
| B13 | Attribution fields (UTMs, gclid) in the intake (`sendAttribution`) | `BRANDEN` `API` | Stored first-party today |
| B14 | Privacy controls: private report access, retention and deletion policy, no indexing of reports, and discreet handling of explicit content | `INFRA` `LEGAL` | Required before any dashboard |

**QA gates (staging only).** Test each of these, compare old and new reports for the same test subjects, and confirm:
- personal subjects;
- business subjects;
- clean results;
- negative results;
- a same-name collision;
- missing profiles;
- an unavailable provider;
- the confirmation-required flow;
- duplicate submissions;
- failed submissions;
- real links and counts that reconcile;
- no fabricated findings;
- no premature conversions;
- no production events on staging.

**No production scan without permission.**

## Track C. Future products and services

Proposals, except the plans marked published below. Each unpublished item needs the flags shown.

The ladder, with its release gates, is in [`src/data/pricing.ts`](../src/data/pricing.ts) (Comparison & Pricing Handoff §04–05).

**Approved by Cody, 29 Nov 2026.** The intro $498 is kept (Repair Intro, billed every 29 days, setup by severity). Repair, Build, Protect Managed and Crisis are published. Private Client and Enterprise wait on their release gate, and the software tiers wait on the build.

| Plan | Setup | Monthly | Release gate | Flags |
|---|---|---|---|---|
| Repair Core / Plus / Intensive | $0 | $2,500 / $3,750 / $5,625 | Confirm labor, content costs, exclusions, realistic timelines | `PRICING` `OPS` |
| Repair Private (by application: apply, consult call, written proposal) | One-time $7,500–$25,000 | Set by severity in the written proposal | Same | `PRICING` `OPS` |
| Owner + Business (owner's name and business name: Repair + Protect) | From $4,500 one-time | Set by the severity of both cases, quoted after the audits | Same as Repair, for two subjects with separate findings | `PRICING` `OPS` |
| Build Starter / Pro / Authority | $1,500 / $3,500 / $7,500 | $497 / $997 / $1,997 (year one: $7,464 / $15,464 / $31,464) | Confirm eligibility, deliverable quantities, setup capacity | `PRICING` `OPS` |
| Protect Managed / Plus / Executive | If any, quoted after the audit (Branden to confirm) | $497 / $997 / $1,497 | Confirm frequency, sources, SLA, escalation | `PRICING` `OPS` |
| Protect Digital / Personal / Business (future software) | TBD | $49 / $99 / $199 | Software built and cost-validated | `INFRA` `API` `PRICING` |
| Private Client / Executive / Family Office | Custom | $2,500+ / $5,000+ / $10,000+ | Confirm security, access, contracts, staffing | `PRICING` `OPS` `LEGAL` |
| Enterprise Intelligence / Managed / Strategic | Custom | $5,000+ / $10,000+ / $20,000+ | Same, plus the enterprise readiness list below | `INFRA` `OPS` `LEGAL` `PRICING` |
| Crisis | From $10,000 per project (complex $20,000–$30,000+) | $6,000–$15,000+ if needed | Confirm availability, escalation, legal review | `PRICING` `OPS` `LEGAL` |

**Pricing page recommendation.** Show approved starting prices for Repair, Build and Protect, and custom proposals for Private Client, Enterprise and Crisis. Setup fees sit next to monthly fees, along with billing cadence, minimum term, cancellation and scope.

**Published 29 Nov 2026.** To add a plan later, set `approved: true` and fill its TBD fields; `publicPlans()` keeps incomplete plans off the site. `check:copy` fails if `/pricing` exists while prices are off, or if the old `/pricing` redirect returns.

**Target gross margins:**

| Service | Margin |
|---|---|
| Repair | 55–70% |
| Build | 60–75% |
| Managed Protect | 65–80% |
| Software | 80–90% |

At $2,500 a month (Repair Core) and a 65% margin, the direct fulfillment budget is $875 a month. Validate costs against that figure.

**Other future offers:**

| Offer | Flags | Depends on |
|---|---|---|
| Private client dashboard (not a restoration of the retired dashboard) | `INFRA` | B9, B14 |
| White-label reports and API for agencies, PR firms, and law firms | `INFRA` `API` `LEGAL` `PRICING` | Reliability, permissions, security, economics validated |

**Enterprise readiness (requirements, not current claims).** Multiple brands, authorized executive monitoring, languages, board reports, encryption, access controls, audit logs, NDAs, retention, a named account owner, API and webhooks, and security documents.

**Pricing facts to settle first (Cody).**
- **The current billing period.** The live $498 Repair is billed every 29 days (12 or 13 charges a year, about $522 per calendar month on average). Confirm this against the existing plan in Commas, and set up the same interval in Whop (which replaces Commas).
- **Existing customers.** Do not migrate them silently.
- **Cancellation wording.** "Cancel anytime" stays only if billing supports it.

## Acquisition

- **Inbound.** The free audit is the call to action everywhere. One audience per lander, all on the same scanner. Segment order from [`strategy.md`](strategy.md) §3 (the research in `segments-and-policy.md` §7.1 ranks professionals ahead of creators):
  1. local and service businesses stuck on Google;
  2. thin-presence brands and founders;
  3. problem-aware repair;
  4. creators (via social ads);
  5. professionals.
- **Outbound Build (not during the build).**
  - Industries, in priority order: roofing, HVAC, plumbing and contractors first (destination: `/lp/contractors`); then med spas, dentists, attorneys, real estate, ecommerce, automotive, and professional services.
  - Use public, business-level gaps only: missing or incomplete listings, inconsistent contacts, thin branded results, outdated profiles.
  - Never infer ownership from a public listing. Never research sensitive personal history for cold outreach.
  - Legal review comes before launch. `LEGAL` `OPS`
- **Referrals.** Law firms, private equity, family offices, PR and executive advisory firms. These start in days 61–90. `OPS`

> **Outreach template (internal, do not send yet):**
> Subject: A few Google visibility opportunities for your business
>
> Hi [First Name], we were reviewing [Industry] businesses around [City] and noticed [actual verified finding(s)] for [Business Name]. ProtectMyBrand helps businesses establish, strengthen and protect their digital presence. Our free Digital Presence & Reputation Audit shows what customers find and what could be improved. No sales call is required. Visit protectmybrand.com. [Verified business address and unsubscribe mechanism]

## Measurement

**Site (in place):**
- GA4 events: `start_scan`, `scan_step_1`, `scan_reached_step_2`, `scan_check_failed`, `scan_submitted`, `scan_confirmed` (key event), `view_service`, `book_call_click`, `compare_cta_click`, `checkout_click`, `private_apply_click`, `purchase_complete` (on /welcome after payment), `kickoff_call_click`.
- These need a GA4 ID before they report.
- The Ads and ChatGPT lead conversion fires only when a scan is accepted (started), with a stable submission ID. The confirmation-link path is B11.

**Business (needs CRM and backend data, `BRANDEN` `OPS`):**
- confirmed audits;
- delivery rate;
- report engagement (where consented);
- audit-to-paid conversion;
- CAC;
- retention;
- gross margin by service.

**Unit economics example (hypothetical, from the Strategy Update):**
- *Assumptions:* $20 of ads plus $5 audit cost per completed audit; 5% convert to paid; $997 a month; 12-month retention; 65% margin.
- *Results:* CAC $500; gross-profit LTV $7,776.60; LTV:CAC 15.55:1; payback about 0.77 months.
- Measure real cohorts before scaling.

**Illustrative mix (not a forecast):** 780 customers, about $508,900 MRR.

## 30 / 60 / 90 days

1. **Days 1–30, foundation.**
   - Launch the approved identity and the lean site, with the scanner preserved (Track A).
   - Inventory the report fields and improve how evidence is presented (B1–B3).
   - Validate pricing and fulfillment.
   - Run authorized competitor audits separately.
   - Validate delivery and tracking.
   - Don't block launch on features that aren't built.
2. **Days 31–60, acquisition.**
   - Run Build and personal campaigns.
   - Pilot business prospecting (after legal review).
   - Benchmark local visibility.
   - Gather consented real proof.
   - Test the managed Protect packages.
3. **Days 61–90, platform.**
   - Pilot historical monitoring (B9) and repeatable AI intelligence (B7).
   - Pilot combined owner/company reports (B8).
   - Pilot the private dashboard and enterprise security.
   - Start approved referral outreach.

**Priority order:**
1. Free audit
2. Build
3. Repair
4. Protect
5. Private Client
6. Enterprise
7. Platform / API

## Approval and dependency register

| Owner | Decisions |
|---|---|
| Cody | Prices and scope; audience pages (`/enterprise`, `/private-client`); future subscriptions; checkout billing period; booking URL; GA4 ID; proof assets |
| Branden / backend | Report schema and sample (B1); provider coverage; business subjects; combined audits; AI and Business Profile checks; confirmation event; delivery |
| Counsel | Privacy; minors (the "Under 18" option); outreach; retention; professional verticals; legal pages; consent approach |
| Design | Final vector artwork sign-off; trademark clearance |
| Builder (this repo) | Preserve the original brief; produce staging QA evidence; flag missing assets; publish no unvalidated capability |
