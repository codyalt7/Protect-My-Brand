# Report kit: audit report format, PDF and emails

The scanner backend finds the evidence. This kit turns that evidence into the branded deliverables:

- **`report.pdf`**: the private audit report, built to the 10-section report contract (Strategy Update §03, Final Handoff §08–09).
- **`email-report.html`** + **`email-report.txt`**: the email that delivers the report, with a summary, the top findings and the next step.
- **`email-confirm.html`** + **`email-confirm.txt`**: the "confirm your email to start your audit" email.

Nothing here runs on the website. The backend (Branden) produces one JSON file per audit, then renders and sends.

```
scanner ──> report.json ──> render.mjs ──> report.pdf + email-report.html/.txt ──> email provider
             (schema)        (validate)
```

## Files

| Path | What it is |
|---|---|
| `schema/audit-report.schema.json` | The data contract (JSON Schema 2020-12). Every field is documented inline. |
| `render.mjs` | Validates a report, builds the view, renders the HTML and text, and prints the PDF with headless Chromium. |
| `recommend.mjs`, [`PLAN-RULES.md`](PLAN-RULES.md) | Plan selection rules v1.0: which plan the report recommends, chosen from the evidence the same way every time, with the reason printed. |
| `score.mjs`, [`SCORING.md`](SCORING.md) | PMB Reputation Score v1.0 (approved by Cody, 29 Nov 2026): Reputation and Visibility, computed from the evidence. |
| `templates/*.mustache` | Logic-less Mustache templates: report, report email (HTML and text), confirmation email (HTML and text). |
| `config.json` | Company name, sender, links, the **mailing address** (required before sending), the booking link for calls with Branden (`booking_url`, `advisor_name`), the apply link, checkout hosts, timezone. |
| `samples/` | Fictional sample data: a person with a court case and a forum allegation, a local business with a thin presence, and a confirmation request. |
| `test.mjs` | Checks the samples and confirms that bad data is refused. |
| [`SCANNER-FIELDS.md`](SCANNER-FIELDS.md) | For Branden: the fields the scanner needs to send, compared with the current report. |

## Run it

```bash
npm run report:samples                     # renders both samples (with PDFs) into report-kit/out/
npm run test:report                        # report-kit checks
node report-kit/render.mjs report path/to/report.json --pdf --out out/123
node report-kit/render.mjs report path/to/report.json --pdf --report-url https://... --report-expires "Dec 12"
node report-kit/render.mjs confirm path/to/confirm.json --out out/confirm
```

Add `--strict` in production. It fails on any warning, including a missing mailing address.

**Library use (Node backend):**
```js
import { renderReport, renderConfirm } from './report-kit/render.mjs';
const { files, warnings } = await renderReport(report, { pdf: true, strict: true });
// files['report.pdf'], files['email-report.html'], files['email-report.txt'], files['email-subject.txt']
```

**Other backends (for example Python):**
- Call the CLI.
- Or run it once with `--view` to get `view.json`, then render the same templates with `chevron` (Mustache), inline the CSS with `premailer`, and print the PDF with Playwright for Python.
- The templates have no logic of their own: everything they need is in the view.

## Rules the renderer enforces

These block rendering:

- **Schema:** required fields, enums, `https` links, and a `classification` on every confirmed result.
- **Counts:**
  - They are computed from `results`; the backend never supplies them. So the report's numbers always reconcile with the evidence.
  - Unique pages are counted separately from repeat appearances.
- **Findings:**
  - Every finding references real results, and each needs a clickable source. AI-answer captures are the exception.
  - A finding can't use a result marked "not you".
  - A high finding needs a counted negative result.
- **Language:** reports may be hard-hitting, but never false. Fake deadlines and countdowns ("act now", "last chance"), removal promises ("we will remove") and guarantees (unless negated) are refused.
- **Business Profile:** business audits only, and "unclaimed" only when verified.
- **Plans:** an `engagement.plan_name` must be a plan published on `/pricing` (read from `src/data/pricing.ts`).
- **Score:** the kit computes the PMB Reputation Score (method v1.0, [`SCORING.md`](SCORING.md)); the scanner never supplies it, so it always matches the evidence. Reputation and Visibility are kept apart, and a person with too few verified results is not scored.
- **Plan choice:** leave `engagement.plan_name` out and the kit picks the plan with plan rules v1.0 ([`PLAN-RULES.md`](PLAN-RULES.md)) and prints why. A strategist who sets `plan_name` to a different plan must add `override_reason`.
- **Plans:** the recommended plan, its upgrade and the Protect add-on come from `/plans.json`, the same data as `/pricing`. A by-application plan can never carry a checkout link, and checkout links can be limited to approved hosts (`config.checkout_hosts`).

These come back as warnings (fatal with `--strict`):
- an empty mailing address;
- a recommended plan with no checkout link yet (the report then offers a reply);
- a snapshot row captured under another query;
- a first name that looks like the first word of a business name.

## What the report contains (page order)

1. **Summary page:**
   - who and what was searched (engine, location, locale, device, time);
   - computed counts;
   - a factual headline and summary;
   - "No negative results identified within the searches performed" when that is true;
   - what the person told us worries them;
   - the top three findings;
   - what people see for the main query.
2. **Findings, worst first.** Each has:
   - a factual summary, with allegations marked as allegations;
   - optional screenshots;
   - why it matters;
   - context and outcome;
   - the recommended action and its route;
   - a sources table: link, publisher, query, position, published date, capture time, match.
3. **What is working**, and the **identity check** (same-name results listed, never counted against the person).
4. **Digital presence** (owned sites, profiles, listings, missing assets), plus the **Google Business Profile** for business audits.
5. **AI answers**, only when captured: assistant, prompt, time, excerpt, citations, assessment.
6. **Coverage and limits:**
   - a status for every category: found, none found in checked scope, unverified, not applicable, or not checked;
   - what was not checked or not verified;
   - how the audit works;
   - the limits statement.
7. **Action plan:**
   - routes (Repair, Build, Protect, Crisis, no action, clarify identity), each tied to finding numbers;
   - an optional four-step timeline, labelled as a plan, not a promise;
   - an optional plan and price, always after the findings.
8. **Your plan options**, after the findings. Each option has its own button:
   - the plan we recommend, with its checkout;
   - the next tier up (`upgrade_to`), shown with the monthly difference;
   - **Protect Managed as protection moving forward**, shown with the combined monthly total.

   Buttons go to the Whop checkout links in `src/data/pricing.ts`, served through `/plans.json`, or to a case-specific link the scanner passes (`checkout_url`, `upgrade_checkout_url`, `protect_checkout_url`, `bundle_checkout_url`). With no link, the option offers a reply or a call. Repair Private is always "Apply".
9. **Next step:**
   - reply to the email, or book a call when `booking_url` is set;
   - the Repair Private application when `plan.private_candidate` is set;
   - Owner + Business when `plan.owner_business_candidate` is set.

## From the current report to this format

This compares the current emailed report (seen in a consented test, 28 Nov 2026) with this kit. The current report gets the hard part right: real searches, real sources, screenshots, same-name exclusions and the other side of each story. This kit keeps all of that and fixes the rest.

| Current report | In this kit | Why |
|---|---|---|
| 0–100 risk gauge ("Moderate risk") with no documented method | Reputation and Visibility scores, method v1.0 ([`SCORING.md`](SCORING.md)), computed from the evidence, with the working printed | Approved by Cody, 29 Nov 2026. Meets Final Handoff §09: documented weights and missing-data rules; absence is never scored as risk |
| Verdict headline written as a fear statement | `summary.headline`, factual; the renderer refuses fear and urgency language | Build brief §7 copy rules; the report is the deliverable, not a pitch |
| "Your 3 biggest risks" with "Could cost you" | Top findings with "Why it matters" | Same information, calmer framing |
| "What people see when they Google you" | `snapshot` | Kept: it is the strongest part of page 1 |
| "The proof" screenshots | `findings[].screenshots`, plus a sources table on every finding | Adds a clickable URL, query, position, published date and capture time per source (§08) |
| "To be fair" | `findings[].context` ("Context and outcome") | Kept |
| "What's working" | `working` | Kept |
| "Checked, not counted", "Not verified", "Not completed" | `identity`, `not_verified`, `not_checked`, plus a `coverage` table per category | Adds "none found within checked scope" vs "not checked" (§08) |
| "11 of the 32 results we counted are negative" | Computed counts: confirmed, positive, neutral, negative, unresolved, not you, unique pages | Counts reconcile with the evidence automatically |
| Google AI Overview screenshots | `ai_answers`: prompt, time, excerpt, citations, assessment | Structured AI capture (roadmap B7) |
| "First 48 hours, weeks 1–4…" timeline | `plan.steps`, with a "plan, not a promise" note; routes tied to findings | Keeps the timeline, adds evidence-linked routes |
| Red closing banner with urgency copy | Navy "Questions?" block: reply, book, and Private or Owner + Business when flagged | No pressure copy in the deliverable |
| Old black and red styling | Approved navy and blue identity, vector logo | Master brief §02 |
| Not present | Search context (location, locale, device), digital presence table, Business Profile status | §08–09 |

## Checkout and upsell setup (Whop)

These Whop facts come from the official `@whop/sdk` 2.8.1. See [`docs/flows.md`](../docs/flows.md).

1. **Plans in Whop.** Create each fixed-price plan with the same price and billing as `src/data/pricing.ts`:
   - `billing_period` is set in days, so Repair Intro uses 29;
   - `renewal_price` is charged every period. `initial_price` is a one-time fee Whop adds on top of the first period, so it holds the setup fee alone (Repair Intro + setup: $2,500 + $498 = $2,998 first).

   Paste each plan's link into `checkoutUrl`. The site's "Start this plan" buttons use it, and so do reports that have no per-report link.
2. **Per-report checkout links.**
   - For each plan option in a report, the backend creates a Whop checkout configuration with `metadata: { report_id, plan, role }` and a `redirect_url`.
   - It passes the `purchase_url` as `engagement.checkout_url`, `upgrade_checkout_url` or `protect_checkout_url`.
   - Whop copies that metadata onto the payment and membership, so every purchase links back to the audit.
3. **Repair Intro with a setup fee.** Under rule R8b, use a variant whose first charge includes the page-one setup ($2,998, then $498 every 29 days). Pass it as `engagement.checkout_url`, or set it as `checkoutUrlWithSetup` on the plan.
4. **Protect add-on and upsells.** Whop's API has no order bumps or one-click upsells, so we handle them ourselves:
   - the report and email offer the next tier and Protect Managed, each with its own checkout;
   - a combined variant (plan plus Protect Managed) can be set as `bundleCheckoutUrl`;
   - the purchase flow sends a Protect offer email on day 3 if the customer didn't add it.

   The upgrade ladder lives in `upgradeTo`:
   - Intro → Core → Plus → Intensive → Repair Private (apply);
   - Build Starter → Pro → Authority;
   - Protect Managed → Plus → Executive;
   - Owner + Business → Repair Private.
5. **Limit checkout links to Whop.** Set `config.checkout_hosts` to Whop's checkout host(s), so a report can never link anywhere else.

## Sending the email (backend checklist)

- [ ] Sender: `pmb@protectmybrand.com`, with SPF, DKIM and DMARC set for the sending provider.
- [ ] Subject: `email-subject.txt` ("Your private audit for {name} is ready"). Send the HTML and text parts together.
- [ ] Attach `report.pdf`. Or pass `--report-url` for a private, expiring link once private report access exists (roadmap B14).
- [ ] Put the real mailing address in `config.json` → `physical_address`. CAN-SPAM requires it, and `--strict` refuses to render without it.
- [ ] The logo image is served from `https://www.protectmybrand.com/brand/pmb-logo-email.png`, which goes live with the site.
- [ ] Keep the report email transactional. Any follow-up sequence is a separate marketing email with an unsubscribe link.
- [ ] Do not log or forward report contents to analytics or ad tools. Do not put names or findings in tracking URLs.
- [ ] Owner + Business: send two separate reports (owner, business) until combined audits exist (roadmap B8).
- [ ] Test on staging only, never with a production scan without permission. Use Gmail, Outlook and Apple Mail, and check the HTML stays under Gmail's 102 KB clipping limit.
