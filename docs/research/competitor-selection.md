# Competitor deep dive and homepage chart selection

Checked live on **29 November 2026**. These were read-only fetches of each firm's own public pages: no forms were submitted and nobody was contacted. This supersedes the search-index-only figures in [`competitors.md`](competitors.md) wherever they differ.

## How the chart firms were chosen

The candidates came from the [earlier research](competitors.md) and fresh 2026 search signals. Most "best of" lists are self-published by the firms they rank, so they were used to find names, not to rank them.

Each candidate was scored on four questions:

1. **Real alternative?** Would a PMB prospect actually weigh this firm against us?
2. **Distinct model?** Agency retainer, automated free report, privacy tool, or local software.
3. **Verifiable?** Does the firm publish enough to fill every chart row with sourced facts, so no "Unknown" column sits next to ours (that would imply superiority)?
4. **Fair contrast?** Can we compare without disparaging anyone or making a superiority claim?

## Verified facts (live, 29 Nov 2026)

| Firm | First step | Results handling | Who | Published price | Terms | AI |
|---|---|---|---|---|---|---|
| **Reputation Pros** ([home](https://reputationpros.com/), [pricing](https://reputationpros.com/pricing/)) | "Free 30-Minute Reputation Assessment", plus "Request a free audit" on the pricing page | "We'll review what shows up when people search your name and recommend the plan that fits" | Individuals; Business (incl. corporate, enterprise, crisis) | Foundation $3,000/mo (2 terms), Advanced $5,000, Elite $7,500, VIP $10,000+; Knowledge Panel add-on $750/mo | "Month to month · no long-term contract"; "Cancellation requires 30 days' written notice, followed by one (1) Final Invoice" | "AI Reputation Management", "Reddit & AI Visibility" |
| **Reputation X** ([home](https://www.reputationx.com/), [pricing](https://www.reputationx.com/pricing)) | "Get a Free Assessment"; free RepuScore tool | RepuScore "grades your search results, reviews, and sentiment into one number from 0 to 100" | "Executives, companies, brands, and public figures" | Targeted Suppression from $3,000/mo; Full $5,000; Enterprise $10,000; Ongoing Protection $2,000; GEO $3,000; Ongoing AI Monitoring $2,000; Custom from $8,000. "Sample investments… Your pricing may vary." | "We don't lock you into long-term contracts"; typical engagement 6–12 months | GEO, AI Misinformation Correction |
| **ReputationDefender** by Norton ([home](https://www.reputationdefender.com/), [report card](https://www.reputationdefender.com/report-card), [solutions](https://www.reputationdefender.com/solutions)) | "Free Reputation Report Card… instant", plus "Schedule a Free Consultation" | "AI-powered… sorts them according to the impact on your reputation… assign you a reputation grade"; "The report card is based on a name, not a person" (same-name results may appear; the user marks them) | Personal, executive, business; privacy | Not listed (pricing URL returns 404; no prices on home or solutions) | Not stated on the pages checked | Not seen on the pages checked |
| BrandYourself ([home](https://brandyourself.com/)) | "Free risk scan… 60 seconds. No credit card"; Reputation Score + action plan; free consultation | Score-based | Individuals and businesses; privacy software | Managed packages not priced ("a Reputation Advisor will… give you a personal recommendation") | Not stated | Not seen |
| NetReputation ([home](https://www.netreputation.com/)) | "Free Consultation", phone 800-200-3000 | Not stated | Business and individual | Not listed | Not stated | "AI Visibility Monitoring", "AIO Service"; also "Google Business Profile Optimization" |
| Status Labs ([home](https://statuslabs.com/)) | "Get a free quote" | Not stated | Executives, companies (offices incl. Miami) | Not listed | Not stated | AI Search (GEO); proprietary AI monitoring |

## Decision

**Homepage chart: Reputation Pros, Reputation X, ReputationDefender, and ProtectMyBrand.**

- **Reputation Pros and Reputation X** are the two agency-retainer benchmarks the original brief priced against. Both publish starting prices and terms, so every row is verifiable.
- **ReputationDefender** is the best-known free automated report: the Norton brand, and the closest substitute for our free audit. Its own FAQ gives an honest, sourced contrast on same-name results. Its price row reads "Not listed on its site", which is a verified observation, not an attack.
- **Not on the homepage:**
  - *BrandYourself* repeats ReputationDefender's free-scan model with lower recognition, and its managed prices aren't published.
  - *NetReputation* and *Status Labs* are consultation- or quote-first with no published prices, so most rows would be blank. NetReputation also leans on "#1 by Newsweek" claims that we should not amplify.
  - All three can be added to the full `/compare` page later as columns with honest "Unknown" cells.

**Rows on the homepage (all four firms verified):**
1. Free first step
2. How the free check treats results
3. Who it serves
4. Published starting price

Contract terms, AI, and monitoring stay on `/compare`, because ReputationDefender has no public information for them.

## Watch list (not in the chart)

- **NetReputation** sells Google Business Profile optimization and AI visibility monitoring. It is the closest overlap with our Build path. Re-check before launching Build ads.
- **Status Labs** has a Miami office, which matters for local positioning.
- **Reputation Pros now offers a "free audit"**, so "free audit" alone is not a differentiator. Ours stands on being a **private emailed report with verified matches and no sales call**.

## Keeping it honest

- Re-check every homepage cell at least **every 45 days**. The chart hides itself automatically once any cell is older than that, and Home falls back to the method/limits line.
- To update a cell: edit `src/data/compare.ts`, set `checked` to the new date, and keep the source URL. `npm run build && npm run check:copy && npm test` must pass.
- Never add "best", "#1", "faster", or "cheaper" language. `check:copy` fails on it.
