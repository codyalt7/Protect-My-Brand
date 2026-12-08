# PMB Reputation Score: method v1.2

**Status: v1.2 approved by Cody, 2 Dec 2026 (v1.1 approved 2 Dec 2026, v1.0 approved 29 Nov 2026).** Implemented in [`score.mjs`](score.mjs) and shown on every audit report and report email.

This meets the Final Handoff §09 rule ("validate weights, denominators, evidence, missing data and applicability; separate visibility from reputation risk; never penalize someone simply for being absent online").

- **Legal:** counsel should review the public wording of the score before it appears in ads or on the website. Roadmap B10 carries the `LEGAL` flag.
- **Website:** the site does not advertise the score yet.

## Two scores, never blended

| Score | Question it answers | Range | Higher means |
|---|---|---|---|
| **Reputation** | Of what people see about you, how much is negative? | 0–100 | Better |
| **Visibility** | How much of what people find is accurate and yours? | 0–100 | Stronger presence |

A thin presence lowers **Visibility**, never **Reputation**. A person or business with almost nothing online is not "at risk"; they are under-represented, and the report says so.

## The scanner never supplies a score

The kit computes both scores from the report's own evidence:
- `results`: each with query, position, identity match and classification;
- `findings`: severity and evidence;
- `snapshot`, `presence` and `business_profile`.

So the score always reconciles with what the report shows. The report prints its working: the inputs, the weighting and the arithmetic.

## Reputation score

**Which results count**
- Only results **confirmed as the subject's**.
- Same-name results ("not you") never count.
- Unresolved results do not count either; they lower confidence instead.

**How each result is weighted.** Every confirmed result gets a weight, which is its **position weight** multiplied by its **search weight**.

| Position weight | |
|---|---|
| Positions 1–3 | 1.0 |
| Positions 4–6 | 0.7 |
| Positions 7–10 | 0.5 |
| Position 11 or later | 0.25 |
| AI answer (Google AI Overview and similar) | 0.8 |
| Position not measured | 0.5 |

| Search weight | |
|---|---|
| The plain name, or the name with a place (e.g. "Jordan Avery Tampa") | 1.0 |
| A checking search, with a word such as reviews, complaints, lawsuit, scam, legit, fraud, arrest, mugshot, court, sued, BBB or ripoff, or limited to particular sites (our `site:` court, complaint and directory sweeps) | 0.5 |

Checking searches count for less because fewer people run them, and because they surface negatives by design.

**Severity.** A negative result's weight is multiplied by the most serious finding that cites it:

| Finding | Multiplier |
|---|---|
| High | 1.5 |
| Medium, or not cited by any finding | 1.0 |
| Low | 0.75 |

**Formula**

```
negative share = (sum of weights of negative results × severity) ÷ (sum of weights of all confirmed results), capped at 100%
Reputation     = round(100 × (1 − negative share)), then capped (v1.1, below)
```

**Caps for serious findings (v1.1)**

Many neutral pages must not average a serious problem away: a report can't say "Strong" next to a scam allegation people see first. "Page one" means positions 1–10 of a plain name search (the name, the name with a place, workplace or handle; not a "scam" or "lawsuit" search), or an AI answer.

An AI answer means Google's AI Overview for the name, or a ChatGPT or Perplexity answer to a question about the person that repeats the finding (the scanner lists the findings each answer repeats in `ai_answers[].finding_ids`). Corrected 2 Dec 2026 to match this text: the code had only counted the AI Overview, and counted `site:` sweeps as plain name searches.

| What people see | Reputation is at most |
|---|---|
| A high-severity finding confirmed as theirs on page one | **49** (Needs attention) |
| A high-severity finding only in checking searches ("name scam", "name lawsuit"), or a medium-severity finding on page one | **84** (Good) |

**Legal matters (v1.2, approved by Cody, 2 Dec 2026)**

Three lawsuits must not score like one. Every legal matter about the person (a lawsuit, court case, judgment, or regulator action such as an FTC or SEC order) lowers the ceiling, wherever it shows up:

| Legal matters | Reputation is at most |
|---|---|
| 1 | **69** (Mixed) |
| 2 | **49** (Needs attention) |
| 3 or more | **29** (Serious) |

The lowest ceiling that applies wins. A finding that groups several court records counts each record. How serious a legal matter is comes from the dates on its pages, decided by the scanner's code, not by the AI: high within 5 years or undated, medium when older, never lower (it happened). An AI answer (ChatGPT, Perplexity) that repeats a finding counts as page one.

The report shows the formula's number and the cap with its reason, for example: "That alone would give 92, but a serious finding shows on page one of a search for your name, so the score is capped at 49."

**Missing data**
- **Too few confirmed results:** with fewer than **3**, reputation is **not scored**. The report says "Not scored: too few verified results" and explains that being absent online is never scored as a risk.
- **Confidence:**
  - **High:** 8 or more confirmed results, and unresolved results are no more than 15% of confirmed plus unresolved.
  - **Medium:** 4 or more confirmed, and unresolved no more than 30%.
  - **Low:** anything else.

**Bands**

| Score | Band |
|---|---|
| 85–100 | Strong |
| 70–84 | Good |
| 50–69 | Mixed |
| 30–49 | Needs attention |
| 0–29 | Serious |

## Visibility score

Points are earned from three parts. A part that doesn't apply is left out of the total rather than counted as zero.

| Part | Points | How |
|---|---|---|
| Own results in the main search | 40 | The subject's own pages, as a share of the top results shown for the main query (positions 1–5, plus any AI answer) |
| Key sites, profiles and listings | 40 | From the presence table: found = 1, incomplete, outdated or inconsistent = 0.5, missing = 0, unknown = left out |
| Google Business Profile (business audits only) | 20 | Found = 20; incomplete or duplicate = 10; missing or unclaimed = 0; unknown, not checked or not eligible = left out |

```
Visibility = round(100 × points earned ÷ points possible)
```

A personal audit is scored out of 80 points, not 100. A personal audit is never marked down for business-only checks.

**Bands**

| Score | Band |
|---|---|
| 70–100 | Strong |
| 40–69 | Partial |
| 0–39 | Thin |

## Worked examples (the fictional samples in `samples/`)

**Jordan Avery (personal): Reputation 49, Needs attention, high confidence. Visibility 63, Partial.**
- Reputation: 11 confirmed results with a total weight of 7.7. The negatives are the court opinion (high, ×1.5) and the forum thread (medium), weighted 3.3. Negative share 42%, so the formula gives 100 − 42 = 58. The court opinion (high) ranks second for the name, so v1.1 caps the score at 49.
- Visibility:
  - own pages hold 3 of the 6 top results, 20 of 40 points;
  - 3 of 4 key profiles are found, 30 of 40;
  - the Business Profile doesn't apply;
  - 50 of 80 points gives 63.

**Harbor Point Roofing (business): Reputation 49, Needs attention, high confidence. Visibility 30, Thin.**
- Reputation:
  - the complaint post (high) ranks second for the company name;
  - the 2.6-star review page (medium) ranks third;
  - the news roundup (medium) ranks third for name plus city;
  - the AI Overview above the results is mixed, so it counts as neutral;
  - 12 confirmed results weigh 9.3 and the negatives 4.8: negative share 51%, so the score is 49 (the v1.1 cap for the complaint post is also 49).
- Visibility:
  - own pages hold 1 of the 6 top results (the AI Overview counts as one), 7 of 40 points;
  - 3.5 of 6 presence items, 23 of 40;
  - no Business Profile, 0 of 20;
  - 30 of 100.

## Changing the method

- Change `score.mjs` and this document together, and bump the version.
- Re-run `npm run test:report`; the expected sample scores are asserted there.
- Every report prints the method version and its approval date.
