# How the report picks a plan: rules v1.4

Every audit report recommends one plan, chosen the same way every time from the report's own evidence. The rules live in [`recommend.mjs`](recommend.mjs). The report prints the reason in plain words ("Why we recommend Repair Core: 3 different negative pages are on page one…") and notes that it was chosen by the rules.

- **Override:** a strategist can set `engagement.plan_name` together with an `override_reason`. The reader then sees the strategist's reason instead. If the plan differs from what the rules pick and no reason is given, the kit warns, and `--strict` refuses to render.
- **Upsell:** after the recommended plan, every report also offers the next tier up and Protect as protection moving forward, where the plan allows (see `upgradeTo` and `offersProtect` in `src/data/pricing.ts`).

## What the rules read

| Signal | Meaning |
|---|---|
| Negative pages on page one | Distinct URLs, confirmed as the subject's and classified negative, at position 10 or better (or in an AI answer), across all searches |
| Serious findings | Findings rated high |
| Top-three negatives | Negative results in the top three for the main search |
| Visibility | Visibility score v1.0 ([`SCORING.md`](SCORING.md)) |
| Presence gaps | Presence items missing, incomplete, outdated or inconsistent; a Google Business Profile that is incomplete or duplicated (business audits, rules v1.4) |
| Google Business Profile | Business audits only. The scanner's own Google Maps lookup (business name and city, or their website) sets `business_profile.status`. Only `missing` (the lookup ran and no listing is, or could be, theirs) and `unclaimed_verified` (Google itself marks the listing as not claimed) count as a gap. A listing that might be theirs but isn't confirmed is `unknown`, never `missing` |
| Unresolved negatives | Results we couldn't tie to them yet that are classified negative |
| Analyst flags | `plan.private_candidate` (high-profile or multi-name), `plan.owner_business_candidate` (owner's name and business both affected); any finding routed to `crisis` |

## The rules, in order (the first match wins)

Version 1.4 (9 Dec 2026): a Google Business Profile that is live but incomplete (no website or phone) or duplicated counts as a presence gap for R9, and R10 only calls a presence "strong" at Visibility 70 or more. Version 1.3 (8 Dec 2026, Cody): R0 recommends **Get Found on Google + AI** to a business with no Google Business Profile, or one Google marks as not claimed, when nothing negative needs work first. Version 1.2 (2 Dec 2026): R8b recommends Repair Core instead of Repair Intro with a page-one setup, because Repair Intro no longer has a setup fee and anything harmful on page one gets Core. Version 1.1 (30 Nov 2026) added R9a.

| Rule | When | Plan |
|---|---|---|
| R0 | Business audit; the Google Business Profile is `missing` or `unclaimed_verified`; no crisis, no negatives of theirs and no unresolved negatives (rules v1.3). It comes before R1: the lookup is its own check, not one of the results waiting to be confirmed | **Get Found on Google + AI** ($649, one payment). The bottom line says the business doesn't show on Google Maps (or that its listing isn't claimed) |
| R1 | Fewer than 3 results confirmed, and at least as many unresolved | **No plan yet.** Confirm identity on a call with Branden first |
| R2 | A finding is routed to Crisis (urgent and still spreading) | **Crisis** |
| R3 | Flagged high-profile or multi-name, with negatives | **Repair Private** (by application) |
| R4 | Flagged owner and business, with negatives | **Owner + Business** |
| R5 | 6+ negative pages on page one, or 3+ serious findings | **Repair Intensive** |
| R6 | 4+ negative pages on page one, or 2+ serious findings | **Repair Plus** |
| R7 | 2+ negative pages on page one, or any serious finding, or a negative in the top three | **Repair Core** |
| R8a | Negatives exist, but none on page one | **Repair Intro**, no setup fee |
| R8b | One negative page on page one, below the top three, not serious | **Repair Core** (rules v1.2; was Repair Intro with a page-one setup) |
| R9a | Nothing negative about them, but bad press about a **different person or business with the same name** is on page one for their name (rules v1.1). The page must show the name (a different first name is not a look-alike; a business name must appear whole, so "Protect Your Brand" is not "Protect My Brand"), and results from our sweeps (`site:` limits, or OR groups of checking words) don't count (8 Dec 2026). A page the scanner marks `not_you_reason: unrelated` never counts: it never names them, or it is an AI Overview that only repeats the search ("Searches for a 'Acme' scam usually point to…") (9 Dec 2026) | **Build Pro** when it's 2+ pages or one is in the top three; otherwise **Build Starter**. The report says plainly it isn't about them and can't be removed by them; their own pages can outrank it |
| R9 | Nothing negative, and Visibility under 40, or under 70 with presence gaps | **Build Starter** |
| R10 | Nothing negative, and no R9 gap (Visibility 70+, or 40–69 with every profile and listing in place) | **Protect Managed**, labelled optional. The report says no work is needed |

**Why these thresholds**
- R0: a business that isn't on Google Maps loses the people searching for it nearby, whatever else the searches show. When harmful results of theirs are on record, Repair comes first and the report adds the missing profile as one more sentence.
- Page-one negatives drive what people see, so they size the Repair tier.
- A serious finding (court record, regulator, fraud allegation) or a negative in the top three moves a case up at least to Core, whatever the count.
- Repair Intro is $497 a month with no setup fee (2 Dec 2026); it is only recommended when nothing harmful is on page one (R8a).
- R9 and R10 follow the Final Handoff routing:
  - clean but thin → Build;
  - clean and strong → no work, or optional Protect.

## Upsell on every recommendation

| Recommended | Upgrade shown | Protect add-on shown |
|---|---|---|
| Repair Intro | Repair Core | Yes |
| Repair Core | Repair Plus | Yes |
| Repair Plus | Repair Intensive | Yes |
| Repair Intensive | Repair Private (apply) | Yes |
| Build Starter / Pro | Build Pro / Authority | Yes |
| Build Authority | — | Yes |
| Protect Managed / Plus | Protect Plus / Executive | No (already Protect) |
| Owner + Business | Repair Private (apply) | No (Protect included) |
| Crisis | — | Yes |

## The samples

- **Harbor Point Roofing → R7, Repair Core.** 3 negative pages on page one, 1 serious, and 2 in the top three for the business name. Offers: Repair Plus (+$1,250/mo) and Protect Managed (together $2,997/mo).
- **Jordan Avery → R4, Owner + Business.** The founder's name and the studio both carry negatives on page one. Offers: Repair Private by application.

## Changing the rules

- Edit `recommend.mjs` and this document together, and bump `RULES_VERSION`.
- `npm run test:report` asserts the result for each rule.
