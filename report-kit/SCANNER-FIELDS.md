# What the scanner needs to send

**For Branden.** The new report, its emails, the scores and the plan choice are all built by the report kit from one JSON file per audit. The scanner's job is to find the evidence and send it as data. It no longer formats the report.

- **Format:** [`schema/audit-report.schema.json`](schema/audit-report.schema.json) documents every field.
- **Examples:** [`samples/personal-repair.json`](samples/personal-repair.json) and [`samples/business-build.json`](samples/business-build.json) are complete examples.
- **Check a file:** `node report-kit/render.mjs report audit.json --pdf --strict` lists anything missing or wrong.
- **Check it's complete:** `node report-kit/readiness.mjs audit.json` checks every item the report shows, AI answers first. All **must** items should be ✓.

This list compares the current report (from a consented test, 28 Nov 2026) with the new format.

**Tone.** Reports should make the stakes clear and push people to act, but everything must be true. Each finding says plainly whether it can be removed (`removal`), so nobody pays for a removal that can't happen.

## 1. Already in the current report: send it as data

The scanner already finds these. They need to come out as fields, not as finished text or images.

| Field | What it is | In the current report as |
|---|---|---|
| `report_id` | The intake `submission_id` | Not shown |
| `subject.name`, `subject.audit_type` | Who was searched; `personal` or `business` | Header |
| `recipient.email`, `recipient.first_name` | Where the report goes; first name only for a person | Email |
| `concern` | What they told us worries them most | "You told us…" |
| `search.searches_run`, `search.queries[]`, `search.completed_at` | How many searches, the exact queries, when it finished | "37 live Google searches", scan date |
| `snapshot.query`, `snapshot.rows[]` | The main search and its results, in order | "What people see when they Google you" |
| `findings[]`: `severity`, `label`, `title`, `summary`, `impact`, `context`, `screenshots[]` | Each written-up finding | Finding cards ("Could cost you" becomes `impact`, shown as "What this could cost you"; "To be fair" becomes `context`) |
| `working[]` | What is working | "What's working" |
| `identity.not_you[]` | Same-name people excluded | "Checked, not counted" |
| `not_verified[]`, `not_checked[]` | Seen but not verified; not checked or not completed | "Not verified", "Not completed" |
| `ai_answers[]`: `assistant`, `prompt`, `answer_excerpt` | AI answers captured | AI Overview screenshots |

## 2. New fields to add

### Every result counted, not only the highlights (`results[]`)

The kit computes every count and score from this list, so it must include every result counted (the current report says "32 results we counted").

| Field | Required | Notes |
|---|---|---|
| `id` | Yes | Any stable ID, e.g. `r1` |
| `query` | Yes | The search it came from |
| `position` | Recommended | The rank seen on the page; `null` if not measured. Never estimate it |
| `result_type` | Yes | `web`, `ai_overview`, `news`, `video`, `image`, `local`, `review`, `social` or `other` |
| `title`, `url`, `publisher` | Title required; URL needed on every result a finding cites | The original link, not a screenshot |
| `published_at` | When known | Date the page was published |
| `snippet` | Recommended | The grey description text under the result, exactly as the results page shows it (DataForSEO organic `description`). The report shows it the way Google does |
| `rating` | When shown | `{ "value": 2.6, "count": 14 }`: the star rating shown with the result (review sites, Business Profile) |
| **`captured_at`** | **Yes** | **When the scanner saw it** (date and time) |
| **`category`** | **Yes** | `news`, `official`, `profiles_social`, `reviews_complaints`, `legal`, `forums`, `explicit`, `ai` or `other` |
| **`match`** | **Yes** | `confirmed` (theirs), `not_you`, or `unresolved` |
| **`classification`** | **Yes, when confirmed** | `positive`, `neutral` or `negative`. Today's "CAUTION" has to map to one of these. **Also send it for `not_you` results on page one** (how the page reads): bad press about a same-name person on the subject's page one is shown as a look-alike risk, never as theirs, and drives the Build recommendation (plan rules v1.1, R9a) |
| `owned` | Recommended | `true` for their own site or profile (today's "YOURS") |
| `snippet_only` | When it applies | `true` if the page couldn't be opened and only the search snippet was read |

### Links between findings and evidence

| Field | Required | Notes |
|---|---|---|
| `findings[].evidence[]` | Yes | The result IDs behind each finding. Every finding must cite at least one result with a link |
| `findings[].allegation` | When it applies | `true` when the source reports an accusation, not an established fact |
| `findings[].recommended_action` | Yes | One sentence: what to do about it |
| `findings[].route` | Yes | `repair`, `build`, `protect`, `crisis`, `none` or `clarify`. Use `crisis` only for an urgent issue that is still spreading |
| **`findings[].removal`** | **Yes** | Can it be removed? `may_qualify` (the site's rules or the law may allow it), `can_update` (the publisher or owner can correct it), `not_removable` (public record; it can only be pushed down) or `unknown`. Shown on every finding and in the page-1 bottom line. Never say something can be removed when it can't |
| `findings[].removal_note` | Recommended | One sentence on why, e.g. "Court opinions are public records." |

### Coverage, presence and context

| Field | Required | Notes |
|---|---|---|
| **`coverage[]`** | **Yes** | One row per category with a status: `found`, `none_found`, `unverified`, `not_applicable` or `not_checked`. This is how the report says "none found within the searches performed" honestly |
| `presence[]` | Recommended | Own website, profiles, directory listings, press. Status: `found`, `missing`, `incomplete`, `outdated`, `inconsistent` or `unknown`. This drives the Visibility score |
| `business_profile` | Business audits | Google Business Profile from the scanner's Google Maps lookup (8 Dec 2026): `status`, `eligibility`, `url`, and `rating` and `review_count` if found. "unclaimed" only when Google marks it so; a listing that might be theirs but isn't confirmed is `unknown`, never `missing`. `missing` or `unclaimed_verified` drives plan rule R0 (Get Found on Google + AI) |
| `search.sources_checked[]` | Yes | e.g. Google web results, Google AI Overview, review sites, court opinion sites |
| `search.locale`, `search.geo`, `search.device`, `search.started_at` | Recommended | Search context shown on page 1 |
| `ai_answers[].captured_at`, `citations[]`, `assessment` | When AI answers are captured | `assessment`: `accurate`, `outdated`, `inaccurate`, `unsupported`, `mixed` or `not_assessed` |
| `ai_answers[]` for the AI Overview | When the snapshot has an AI Overview | Send the Google AI Overview answer with `assistant` "Google AI Overview" and `prompt` equal to `snapshot.query`. The snapshot then shows its text and sources inside the results, the way Google does. `assistant` names the tool as the reader knows it ("ChatGPT", "Perplexity", "Gemini", "Copilot") |
| `identity.unresolved[]` | When it applies | Results that couldn't be confirmed either way |
| `plan.routes[]` | Yes | The routes, each with a one-line reason and the finding IDs behind it |
| `plan.private_candidate`, `plan.owner_business_candidate` | When it applies | Analyst flags. They steer the plan choice to Repair Private or Owner + Business |

## 3. Stop sending

| Today | Why it stops |
|---|---|
| The 0–100 risk gauge | The kit computes Reputation and Visibility itself (method v1.0, [`SCORING.md`](SCORING.md)) |
| Finished layout, colors and the closing banner | The kit renders the new design |
| Fake deadlines, countdowns, removal promises and guarantees | Headlines and findings can hit hard ("A federal order naming you is the first thing people see when they search your name with 'scam'"), but they must be true and specific. The kit refuses "act now", "last chance", "countdown", "we will remove" and any guarantee |
| A hand-picked plan | The kit picks the plan with plan rules v1.0 ([`PLAN-RULES.md`](PLAN-RULES.md)). A strategist can still override it with a written reason |
| Emailing the report directly | Phase 3: post the JSON to our endpoint and our flows send it (see [`docs/flows.md`](../docs/flows.md)) |

## Order of work

1. Send a JSON file for one staging test subject, and run `render.mjs --strict` on it to see what's missing.
2. Add `captured_at`, `category`, `match`, `classification` and `evidence` first. With those the report renders, and the counts and scores are correct.
3. Then add `coverage`, `presence` and `business_profile`; these fill the coverage, presence and Visibility sections.
4. Then switch delivery: the scanner posts the JSON, and our flows render, store and send the report.
