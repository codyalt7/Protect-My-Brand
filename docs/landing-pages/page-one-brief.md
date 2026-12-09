# /lp/page-one: the brief behind the individuals landing page

Built on Derick Carneiro's cold-traffic framework ("the 4 sales every ad has to make":
content, hope, value, impulse; 17 elements; process: premises, target, brief, writing).
A landing page for cold traffic has the same job as the ad, only longer: the visitor has
never heard of us, so the page sells attention, then hope, then value, then the decision.
The page's single goal is the free audit. The audit report sells the plan.

Every fact below comes from the live site (src/data/claims.ts, src/data/pricing.ts,
src/config/site.ts). Nothing on the page promises more than those files do.

## Step 1. Premises

| | |
|---|---|
| Brand | Protect My Brand |
| Front-end offer | Free Digital Presence & Reputation Audit: real Google results for the name, what AI assistants say (Google AI Overview, ChatGPT), every result labeled yours / not you / harmful, the route for each harmful result, a recommended plan |
| Delivery | Usually under 5 minutes (was "under 10" until 9 Dec 2026, "about 20" until 2 Dec 2026), by email, private. No sales call. "If we do not find a real problem, we will tell you." |
| Back-end offer | Repair Intro $497 a month, no setup (lighter cases; page-one harm goes to Repair Core); Core $2,500, Plus $3,750, Intensive $5,625 a month, no setup (billed monthly from 2 Dec 2026); Private $7,500–$25,000 by application. No minimum term, cancel anytime. |
| Guarantees (live, terms shown on the page) | Removal: "If we take your case, it comes down, or you don't pay for it" (accepted results, 30 days). Repair: "Off page one in 60 days, or your money back" (named results and searches). |
| Proof (live) | 2,500+ harmful results removed or moved off page one; 99% completion on accepted removals; 96% of clients see a result move within 14 days |
| What we never do | Fake reviews, fake takedown notices, invented court orders |
| Gain now (true) | Report today, usually in under 5 minutes; first movement typically within 14 days |
| Lose by waiting (true) | Every search and every AI answer in the meantime repeats the result |
| Scarcity (real) | Cody, 1 Dec 2026: we take 10 new repair cases a month; 3 December spots left. Kept in src/data/capacity.ts (update `left` as cases start; reset each month). The line hides itself once its month has passed. The free audit is never capped. |

## Step 2. Target

- **Market:** individuals who want what shows up for their name fixed (personal reputation repair).
  Competitors spend here first; it is the proven market.
- **Segment:** people with one harmful result on page one for their name (an old article, a
  complaint post, a court record or arrest, or a namesake's bad press) who have already tried
  something and are still living with it.
- **Avatar:** 30 to 60, a professional, owner or job-seeker whose clients, employers, partners
  or dates search them. Searches their own name often. Has emailed the site, posted profiles,
  asked a lawyer, or paid a firm. Skeptical: has heard reputation companies are scams.
  - Primary desire: search my name and see the real me.
  - Problem: one result defines me, and I can't make it go away.
  - Pains: dreading interviews, meetings and first dates; explaining it before anyone asks.
  - Dream: page one shows my work and my side; nobody brings it up.
  - Fears: losing a job, a client or a relationship over it; paying a firm and nothing moves;
    making it worse.
  - Belief: "Google shows it because it's popular / old news ranks forever / nothing works."

## Step 3. Brief: the 17 elements

### Content sale (hero)
1. **Format:** looks like a private report, not an ad. The sample report on the right shows a real-looking Google page with an AI Overview and a ChatGPT answer.
2. **Topic:** AI assistants now describe people from page one.
3. **Concept:** the bad result is no longer one link of ten; AI turns it into the summary of you.
4. **Visual hook:** the sample report: a flagged court result, then an AI answer repeating it, with "Our check".
5. **Copy hook (H1):** "One bad result on page one. Now AI repeats it."

### Hope sale
6. **Identification:** "You already know which result it is." The moments: before an interview, a meeting, a first date; "I looked you up"; tried everything, still there.
7. **Point of contact:** "It's on page one because nothing ever pushes it off."
8. **Problem mechanism:** page one for a name fills by default with the strongest pages that exist; with few strong pages about you, one bad page wins and stays. New layer: AI answers are written from those same top results. Plus namesakes mixed in.
9. **Function mechanism:** two jobs, in order: verify what is yours, then the right route per result (remove what breaks the rules or the law; outrank the rest with accurate pages, month after month). Why other fixes stall: DIY profiles fade, lawyer letters get ignored or posted, suppression packages skip verification, waiting does nothing.
10. **Solution mechanism:** Verify. Route. Replace.
11. **Conditions:** every platform has its own rules; namesakes are easy to miss; outranking takes months of consistent work, not a weekend.

### Value sale
12. **USP:** the only offer that shows you every result, what AI says, and the route for each, verified and free, before you pay; then works it with written guarantees.
13. **Features:** odds (verified results, right route, guarantee), outcome (your work and your side on page one; accurate AI answers), effort (we file and publish, you approve in writing), time (96% see a result move in 14 days).
14. **Anchoring:** $497 a month to start, next to a lost job offer, a lost client, another year of explaining it.

### Impulse sale
15. **Risk reversal:** free and private audit; no sales call; "if we do not find a real problem, we will tell you"; removal and repair guarantees with terms; no fake reviews or notices.
16. **Gain now:** report, usually in under 5 minutes, with the route for every result; first movement within 14 days.
17. **Lose by waiting:** it stays, and every search and AI answer meanwhile repeats it. And only 10 new repair cases start each month (3 December spots left); when they fill, new cases start next month.

## Writing rules this page follows
- Site voice and scripts/check-copy.mjs (no banned words, no "act now"/"last chance", the free-scan promise on the page, guarantees only beside their terms).
- No invented scarcity or deadlines. The only scarcity is the real repair intake limit in src/data/capacity.ts, with its reason (every result is checked by a person).
- Ads that send traffic here must not assert anything about the viewer (Meta personal attributes policy); the page can speak directly.

## Research behind the copy (1 Dec 2026)

Competitor pages read: ReputationDefender, NetReputation, BrandYourself, Reputation X, Status Labs,
Reputation Pros (Erase, Reputation911, Guaranteed Removals and Minc Law only through third-party
sources). What the page uses from it:

- **Gaps we fill.** None of the individual-facing scans reports what AI assistants say about the
  person; every competitor funnels to a phone call (NetReputation requires a phone number);
  published prices start around $3,000 a month (Reputation X, Reputation Pros; sourced on /compare);
  guarantees are absent or vague ("satisfaction guarantee", "won't stop until"). Hence the
  "usual route vs. this" table, the visible price and setup, and "no call, no phone number".
- **Customer language** (Avvo, Quora, Ask a Manager, Trustpilot, BBB): dismissed charges with the
  mugshot still first; old news under the name; anonymous false posts the site won't remove;
  same-name arrest stories; "is reputation management a scam?"; paid a firm thousands and nothing
  moved. These became the identification list and the FAQ wording.
- **Objections answered in the FAQ:** scam, burned by another firm, can it come down, news
  articles, mugshots after dismissal, doing it yourself for free, fixing AI answers, making it
  more visible, not me, will it come back, cost, sales call.
- **Free routes named on purpose** (credibility): Google removes results from sites that charge
  for removal (support.google.com/websearch/answer/9172218) and has request forms for contact
  details (answer/12719076). Florida §901.43 and California Civil Code §1798.91.1 bar charging a
  fee to remove a booking photo.
- **Conversion practice applied:** form above the fold on phones (360×740 included); sample report
  beside the form before we ask anything (NN/G commitment levels); real questions in visitors'
  words for the FAQ (NN/G); price easy to find, value first (NN/G, CXL); long page for a cold,
  high-consideration offer (CXL).
- **Compliance applied:** guarantee terms beside every guarantee (16 CFR 239.3); setup fee and
  "billed monthly" stated with the price (no drip pricing); the only scarcity is the real
  intake limit (FTC dark patterns report, 2022); no testimonials until real ones exist with
  consent (16 CFR 255, 16 CFR 465).

### Open items flagged by the research (not changed on this page)
1. Proof figures (2,500+, 99%, 96% in 14 days) need records on file before ads run; define
   "a result moves".
2. "If we take your case, it comes down" may trip Google Ads' "improbable result" rule in ad copy;
   keep it on the page beside its terms, not in Google ad text.
3. (Resolved, Cody 1 Dec 2026) The scan starts as soon as the form is submitted; there is no
   email-confirmation step in the live flow. The research read the site's hidden fallback screen
   (shown only if the API ever asks for confirmation) as the normal path. Visitors go straight to
   /thank-you, where the 20-minute timer runs from submission.
4. Cancellation: say exactly how to cancel (by email, no call) once confirmed.
5. (Done, 3 Dec 2026) Hero variants per ad angle for message match: `/lp/page-one/lawsuit`, `/news`,
   `/mugshot`, `/executive`, `/professional` (src/data/angles.ts; not indexed, same body). Each
   changes the eyebrow, headline, intro, the order of the "you already know" moments, the first
   FAQ and the closing line. The form stays on the first phone screen on all six.

## Competitor Google Ads, 2 Dec 2026 (Cody's research agent)

Active US search advertisers: Reputation911, NetReputation, Erase, Reputation Pros, Reputation X,
Status Labs (ReputationDefender, BrandYourself and Igniyte paused). What it changed here:
- The biggest spenders send ads to dedicated pages split by problem (court records, news,
  professions). Hence the angle versions above.
- Every competitor page asks for a call or a quote; none shows a price; most promise
  disappearance ("We Make It Disappear", "Delete It"). Hence two new rows in "the usual route"
  table: what can come down (labeled before you pay) and how fast you know (minutes, not a callback).
- Four lead with "Google and AI". Our audit already checks Google's AI Overview and ChatGPT.
- Phone number: none yet (Cody, 3 Dec 2026), so the pages stay email-only. Add a click-to-call
  number next to the form once there is one; every competitor shows one.
- Price test (running since 3 Dec 2026, `lib/experiments.mjs`): on the six ad landers, each
  visitor is assigned at random, once, to "price shown" or "price hidden" (kept in their
  browser, so return visits match). Hidden replaces the three price spots (comparison row,
  price box, "What does it cost?") with "your free audit names the plan and its exact price".
  Visits (test, version and path only), audit requests and purchases are counted per version;
  the 7 AM morning report shows the running result and says when the gap is likely real (95%).
  Preview either version with `?price=shown` or `?price=hidden` (not counted). The ads must not
  mention the price while it runs. To end it: set `winner` in `lib/experiments.mjs`.
