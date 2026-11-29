# Protect My Brand — Website Build Brief

**For:** a website-builder agent  
**Company:** Protect My Brand LLC (protectmybrand.com)  
**Date of brief:** 28 November 2026  
**Build this first:** the lean site described below. Longer reference material later in this file is for depth on service pages, ads landers, tracking, and migration — not for stuffing the homepage.

This brief is self-contained. Do not invent facts, reviews, logos, statistics, client names, case results, or press credentials. If an asset or decision is missing, use the marked placeholder and move on. Do not contact anyone. Do not submit the live scan form during development; use staging.

---

## Open decisions for Cody

Resolve these before or during build. Until then, follow the default in the right column.

| Decision | Options | Default until Cody answers |
|---|---|---|
| Final homepage headline | A. “We fix what Google says about you.” (recommended for this build). B. “We show you what the internet says about you, then repair what is wrong, protect what you built, or build what is missing.” C. “See what page one says about you. Then fix it, watch it, or grow it.” | Use **A** in the hero. Keep B and C in a comment or design-file note as alternates. |
| Brand tagline | Locked. | Use this line sitewide as the brand tagline (header or quiet line under the logo, default document title, and OG title): **Protect My Brand: your name, fixed and built in Google and AI search.** Do not rewrite it. The homepage H1 can stay the shorter line in §2.1. |
| Show prices on the public site? | Publish the suggested competitive starting prices in §12, keep the live $498 Repair headline until cutover, or hide numbers and say the free scan includes the figure for that case. | **Do not publish the suggested Repair / Protect / Build / Crisis table until Cody confirms it.** Until then, service pages can say “Your free scan includes the figure for your case.” Do not put the live $498/mo Repair headline on the new homepage if the share-taking prices are about to replace it — that figure is far below the comparable Pros and X retainers and undercuts the position. |
| Standalone `/pricing` or `/compare` page | Footer `/pricing`, footer `/compare`, both, or prices only on service pages. | **Prices on each service page after Cody confirms them.** Ship **`/compare`** in the footer (not the main nav) using only verified competitor facts in §4.12 and §12. |
| Booking tool | Calendly, SavvyCal, or another scheduler for “Book a call.” | Put a `[PLACEHOLDER: booking URL from Cody/Branden]` on Contact and in the header. Until it exists, “Book a call” can be a `mailto:pmb@protectmybrand.com` with subject “Book a call.” |
| Phone number on the site | The current public site shows only pmb@protectmybrand.com. Off-site snapshots have listed other contacts; do not use those unless Branden confirms. | **Email only**, unless Cody or Branden supplies a number to publish. If a number is supplied, use it sitewide and in click-to-call. |
| Proof assets | Reviews, consented before/after SERP screenshots, founder photo, logos of real coverage. | Use the labeled placeholders in the Proof stack section. **Never invent substitutes.** |
| Under-18 scans | The current form includes an “Under 18” age option. Counsel should decide if that stays. | Keep the field in the scan form for now, hidden behind step 2, and flag it for counsel. Do not market to minors. |

---

## 1. Role and goal

You are building a new marketing site for Protect My Brand, a Miami reputation firm founded by Branden Condy.

**Goal:** a premium, clear, fast website that makes it obvious what the company does, captures a free-scan lead, and does not get bogged down with extra information.

**What success looks like:**

- A first-time visitor can explain the four services in one breath: Repair, Protect, Build, Crisis.
- The primary action is “Get my free scan.” A call or email is available, not required. The site must keep this promise, word for word: “Free scan. No sales call required. If we do not find a real problem, we will tell you.”
- The site looks like a serious, well-funded firm: calm type, real photography, lots of air, no clutter, no scare tactics.
- Every public claim is either a fact in this brief or a placeholder waiting for a real asset.
- Search and AI crawlers can read the site (schema, llms.txt, clean HTML). Existing URLs redirect so rankings and ads do not break.
- The locked brand tagline is used in the header or footer, Home title, and OG title, word for word.
- The existing Railway free-scan integration keeps working (see §13). Tracking fires correctly, and the Google Ads lead conversion fires only on a confirmed or started scan.

**What you are not doing:** writing ads accounts, sending email, submitting the production scan form, inventing social proof, or promising that a result can be removed, ranked, or moved by a date.

---

## 2. Brand positioning and hero

**Locked brand tagline (use this exact line):**  
Protect My Brand: your name, fixed and built in Google and AI search.

Use the tagline as:

- A quiet line near the logo (header and footer), not as a second homepage headline stacked on the H1.
- The default document `<title>` on Home, and the default `og:title` / `twitter:title` on Home. Inner pages can use `Page name | Protect My Brand` and still put the tagline in `og:description` or a secondary meta line.
- Schema: Organization `name` is Protect My Brand; `slogan` (or equivalent) is the locked tagline.

**Positioning (one line, for service copy and sales context):**  
We show people and brands what the internet says about them, then repair what is wrong, protect what they built, or build what is missing.

**Services in plain language:**

| Service | One-line meaning |
|---|---|
| Repair | Remove what qualifies, and push down the rest. |
| Protect | Watch for new results and verify them before you react. |
| Build (Google Fix) | If you have little or no Google presence, we help you show up accurately. |
| Crisis | If something just broke, talk to a person today. |

### 2.1 Homepage hero (build this)

- **Brand tagline (not the H1):** Protect My Brand: your name, fixed and built in Google and AI search.
- **H1:** We fix what Google says about you.
- **Subline:** Repair, protect, or build your name in search and AI. Start with a free scan.
- **Primary CTA button:** Get my free scan
- **Promise under the field (required):** Free scan. No sales call required. If we do not find a real problem, we will tell you.
- **Field:** one input, placeholder “Your name or business,” then the CTA. Submitting opens or goes to the Free Scan flow with that value pre-filled. This is the existing working scanner — wire it as specified in §13. Do not invent a new intake API.
- **Secondary contact:** `pmb@protectmybrand.com` as a text link. No second pitch.
- **Home title / OG title:** Protect My Brand: your name, fixed and built in Google and AI search.
- **Home meta / OG description (draft):** Repair, protect, or build your name in Google and AI search. Start with a free scan. We do not promise a removal, a ranking, or a date.

**Alternate headlines (do not stack on the page; keep as options):**

- Alternate H1 B: We show you what the internet says about you, then repair what is wrong, protect what you built, or build what is missing.
- Alternate H1 C: See what page one says about you. Then fix it, watch it, or grow it.
- Alternate offer-first subline: Start with a free scan. Then we remove what can be removed, push down the rest, or build a presence if you have none.

**Word caps for the hero:** H1 max 12 words (the recommended H1 is 8). Subline max 20 words (the recommended subline is 18). Promise line max 25 words.

### 2.2 Voice

Calm, direct, specific. Short sentences. Speak as “we.” No hype, no fear stamps, no countdown, no “last chance,” no “we control Google,” no “say what you want AI to say.”

Preferred phrases:

- “Remove what qualifies, push down the rest.”
- “If there is nothing to fix, we will say so.”
- “We do not promise a removal, a ranking, or a date.”
- “Results vary. Search engines and publishers decide what stays and what moves.”

Do not use these words anywhere on the site or in metadata: delve, transformative, tap into, harness, unlock, synergy, elevate, game-changer, leverage, supercharge, navigate, realm, landscape, testament to, dive in, embark, foster, robust, seamless.

---

## 3. Full sitemap

Ship this information architecture. Main nav stays short. Off-nav pages exist but are not in the primary menu.

### 3.1 Main nav and footer

**Header:** logo (home), Repair, Protect, Build, Crisis, About, then “Get my free scan” as the primary button. “Book a call” or email can sit as a quiet text link next to the button. Do not add a mega-menu.

**Footer:** the four services, Free scan, About, Contact, Compare us, Privacy, Terms, Cookies. Email. Optional `/pricing` only if Cody asks. Copyright: © 2026 Protect My Brand LLC. Include the locked tagline once, quietly.

### 3.2 Pages to build

| URL | Nav | Job |
|---|---|---|
| `/` | Yes | Lean homepage, six sections only |
| `/services/reputation-repair` | Yes, as Repair | Repair service page |
| `/services/reputation-monitoring` | Yes, as Protect | Protect / monitor service page |
| `/services/build-visibility` | Yes, as Build | Build / Google Fix / visibility service page |
| `/services/crisis-response` | Yes, as Crisis | Crisis service page |
| `/free-scan` | Primary button | Full scan form and start of the flow |
| `/about` | Yes | Company, founder, standards |
| `/contact` | Header text or footer | Email, booking placeholder, no walk-in location |
| `/legal/privacy` | Footer | Privacy policy |
| `/legal/terms` | Footer | Terms of use |
| `/legal/cookies` | Footer | Cookie notice |
| `/thank-you` | No. Noindex. | Scan status / results delivery page |
| `/lp/executives` | Off-nav | Ads lander: founders and executives |
| `/lp/attorneys` | Off-nav | Ads lander: attorneys |
| `/lp/doctors` | Off-nav | Ads lander: doctors, dentists, med spas |
| `/lp/creators` | Off-nav | Ads lander: creators |
| `/lp/brands` | Off-nav | Ads lander: consumer and ecommerce brands |
| `/lp/local-business` | Off-nav | Ads lander: businesses with no or unclaimed Google Business Profile (presence-scan variant) |
| `/lp/repair` | Off-nav | Ads lander: problem-aware “negative results” traffic |
| `/compare` | Footer only | Factual comparison with Reputation Pros and Reputation X. No disparaging claims. |

**Optional, not required at launch:** `/pricing` (footer only), `/faq` (homepage already has five questions; a longer FAQ can wait), `/results`, `/press`, `/partners`. If you add them later, keep them out of the main nav until they have real content.

**Do not ship empty pages.** If a proof or booking asset is missing, use a placeholder treatment on an otherwise complete page. Do not publish a `/results` or `/press` page that has no real items.

**Canonical host:** `https://www.protectmybrand.com` (apex must keep redirecting to www).

---

## 4. Page-by-page specs

Copy drafts below are for production, subject to the compliance rules in section 7. Trim rather than add. If a section needs a second screen of explanation, it does not belong on the page; it belongs in the scan report or on a call.

---

### 4.1 Home `/`

Six short sections in the main column, in this order, then the footer. Nothing else in the main column (no eight-tile audience grid, no long process, no price table, no red “needs review” stamps).

**Section 1 — Hero + free scan**  
(See §2.1.) Supporting visual: a calm, clearly labeled sample of a report or a search-result card. Label it “Sample” or “Illustrative preview.” Do not simulate a scary “complaint found” stamp. Word caps as in §2.1.

**Section 2 — Four service cards**  
Heading: “What we do.”  
Intro (optional, max 20 words): “Four ways we work, matched to where you are.”  
Each card is a name, one line, and a link to that service page.

| Card | Line (15–20 words max) |
|---|---|
| Repair | Remove what qualifies, and push down the rest. |
| Protect | We watch for new results and verify them before you react. |
| Build (label the card “Build”) | If you have little or no Google presence, we help you show up accurately. |
| Crisis | If something just broke, talk to a person today. |

No extra bullets on the cards. The Build card links to `/services/build-visibility`.

**Section 3 — How it works**  
Heading: “How it works.”  
Three steps only. Title plus 15 words per step.

1. **Find and verify.** We check public results for your name or business and confirm what actually belongs to you.
2. **Choose the route.** Remove what qualifies, push down what cannot be removed, or build what is missing.
3. **Do the work and show proof.** We build or request the changes, then show you what moved, with links.

**Section 4 — Proof strip**  
Heading: optional, or no heading.  
Once real assets exist, show up to three short items (10 words each): a review source, one consented result, and the founder’s name.  
Until those assets exist, show one line only: “What we check, and what we cannot promise.” Link “cannot promise” to the limits on About or to Terms.  
Use `[PLACEHOLDER: needs real asset from Branden]` for any badge, logo, photo, or result that is not in hand. Never invent a substitute. No unattributed statistics. No red fear stamps.

**Section 5 — FAQ**  
Heading: “Common questions.”  
Five questions only. Max 40 words per answer. Add FAQPage schema for these five.

**Q: Can you remove a negative Google result?**  
A: Sometimes, when a platform or publisher policy allows it. If not, we work to push it down with accurate pages. We do not promise a removal or a ranking.

**Q: What if nothing bad is there, I just do not show up?**  
A: That is the Build plan: help you appear accurately on Google and in the places people look, including a Business Profile when you qualify.

**Q: What does the free scan include?**  
A: A private report of what we can verify on page one, what belongs to you, and a recommended next step. If there is nothing to fix, we say so.

**Q: What does it cost?**  
A: Your free scan includes the figure for your case before you pay. Plans are month to month, and you can cancel anytime. Starting prices, once Cody confirms them, live on each service page and on Compare us.

*(After Cody approves §12, you may replace this with a short starting-price answer. Do not put the live $498/mo Repair figure on the new homepage unless Cody explicitly keeps it.)*

**Q: How long does it take?**  
A: The report is aimed at about 20 minutes. Repair and presence work usually take months. We will not give a date for a result to move.

**Section 6 — Final CTA**  
Heading or line (max 20 words): “Find out what page one says about you.”  
Buttons: Get my free scan (primary). Book a call (secondary, booking placeholder or mailto).

**Header and footer** as specified in §3.1. They do not count as the six sections.

---

### 4.2 Repair `/services/reputation-repair`

Keep this page short: hero, what it includes, limits, starting price, short FAQ, CTA.

**H1:** Remove what qualifies. Push down the rest.  
**Subline (max 30 words):** Some results can come down when a platform or publisher policy allows it. Many lawful pages cannot. For those, we build accurate pages that can compete.

**Sections, in order:**

1. **Hero** with H1, subline, CTA “Get my free scan,” secondary “Email us.”
2. **The three routes** (three short columns, one sentence each):
   - Removal, when a platform or publisher policy applies.
   - Correction, when the source can fix an error.
   - Suppression, which means building stronger, accurate pages — not deleting the old one.
3. **What is included** (bullets, not an essay):
   - A verified report of what is ranking and what belongs to you.
   - A written plan for each result: remove, correct, or push down.
   - New or improved assets meant to compete on page one.
   - Proof of every move, with links.
   - Ongoing work and monitoring while you are on a monthly plan.
4. **Limits** (required, plain English): We do not promise that a particular link will disappear, that a ranking will arrive by a deadline, or that a result will be invisible to everyone. We do not post fake reviews. We will not claim a result can be deleted before we check the source and the applicable route.
5. **Starting price** (only after Cody confirms §12): suggested Repair Core **$2,250/mo**, no setup (25% under the $3,000/mo entry retainers published by Reputation Pros and Reputation X). Higher suggested tiers are in §12. Month to month. Your scan names the figure for your case before you pay. Until confirmed, write: “Your free scan includes the figure for your case. Plans are month to month.” Do not publish $498/mo as the Repair headline on the new page unless Cody keeps it.
6. **Short FAQ** (three questions are enough): Can every article come down? How long does suppression take? What do you show me each month?
   - Not every article. Lawful, accurate pages often stay. We push those down when we can.
   - Usually months, not days. Search engines decide what moves and when.
   - A report with links to what we published, requested, or measured.
7. **CTA:** Get my free scan. Email pmb@protectmybrand.com.

**Related links (quiet):** Protect, Build. Do not recap those services here.

**Meta title:** Reputation Repair | Protect My Brand  
**Meta description:** A repair plan starts with what searchers actually see. We remove what qualifies and work to push down the rest. Free scan. No promise of a ranking or a date.

---

### 4.3 Protect `/services/reputation-monitoring`

**H1:** Know first. Verify before you react.  
**Subline:** We watch the public results tied to your name or business and check new ones before you act. An alert is a lead to review, not proof of a problem.

**Sections, in order:**

1. **Hero** + Get my free scan.
2. **What we watch** (short bullets): search results for your name or brand; news and articles; reviews; public social and forum threads; and how major AI assistants describe you (ChatGPT, Google AI Overviews, Gemini, Perplexity, and others we add over time). Private, paywalled, or unindexed pages can be missed.
3. **How an alert works:** We flag a new result, check whether it is actually you, and tell you what we could verify. A person still decides what to do next.
4. **What is included:** named-term monitoring, human verification of matches, a simple change log, and a recommended next step (ignore, repair, or build). AI-answer checks are a bullet here, not a separate homepage block.
5. **Limits:** Monitoring is not exhaustive. Same-name matches are common. We do not treat an unverified mention as a fact.
6. **Starting price:** `[PLACEHOLDER: confirm Protect prices with Cody before publishing. Suggested only, see §12: Protect $497/mo; Protect Plus $997/mo; Protect Executive $1,497/mo.]` If unapproved at launch, write: “Protect plans are priced after your scan, once we know which names and terms to watch.” These are monitoring plans, not a full “firewall” campaign. Include AI-answer checks and a written monthly scorecard as bullets, not as a separate homepage product.
7. **Short FAQ + CTA.**

**Meta title:** Reputation Monitoring | Protect My Brand  
**Meta description:** Catch a new result, then verify it before you react. Monitoring flags changes; a human still checks what belongs to you.

---

### 4.4 Build `/services/build-visibility`

This is a first-class service, equal to Repair. On the site, the nav label is **Build**. In body copy you may also say **Google Fix** once, as the name for fixing a thin or missing Google presence. Do not hide this page or fold it into Repair.

**H1:** Be easy to find, and described accurately.  
**Subline:** For people and businesses with little or no Google presence — even if nothing bad is ranking. We help you show up with accurate profiles and pages. We cannot promise a knowledge panel, a page-one position, or what an AI assistant will say.

**Sections, in order:**

1. **Hero** with H1, subline, primary CTA “Get my free scan” (this uses the **presence-scan** variant in §4.6 and §13), secondary “Email us.”
2. **Who this is for (one line):** New founders, local businesses with no Business Profile, doctors, attorneys, creators, and brands whose name search is thin or confusing.
3. **What we do** — short grouped bullets, not an essay. This is where the extra services live, not on Home:
   - **Presence audit:** what appears for your name or business, and what is missing, with links and dates.
   - **Google Business Profile:** setup, cleanup, and verification support when the business qualifies under Google’s rules. Google decides verification.
   - **Branded search buildout:** a clear bio or company page, plus accurate pages meant to compete for your name search.
   - **Profiles:** setup or cleanup on high-authority sites that fit the case (for example LinkedIn and Crunchbase).
   - **Press:** a press release, clearly labeled as such, and outreach for guest or podcast placements where it fits.
   - **Schema and knowledge graph:** structured data on owned pages; Wikidata or knowledge-panel support only where the subject is eligible. Nobody can buy a knowledge panel.
   - **AI answers:** we check how major assistants describe you and work on accurate, citable sources. No one controls what an assistant says.
   - **International / multilingual:** extra-language or extra-country profiles only when that is in the plan.
   - **Reviews:** the same invitation sent to every customer. No incentives, no fake reviews.
   - **Monthly scorecard:** a note on what went live, with links.
4. **How it works** (three short steps): audit what is missing; build or request the accurate assets; show proof each month.
5. **Limits and eligibility:** Google decides Business Profile verification and what appears in knowledge panels. Wikipedia and Wikidata have their own rules; paid Wikipedia work, if ever offered, must follow disclosure rules and is never guaranteed to be accepted. We will say no when a request does not qualify.
6. **Starting price:** `[PLACEHOLDER: confirm Build / Google Fix prices with Cody before publishing. Suggested only, see §12: Starter $1,500 setup + $497/mo; Pro $3,500 setup + $997/mo; Authority $7,500+ setup + $1,997/mo.]` If unapproved at launch, write: “Build plans are quoted after your presence scan.” Month to month after setup. Your scan names the figure for your case before you pay.
7. **Quiet link:** Compare plans → `/compare`.
8. **Short FAQ** (four questions are enough): Do I need this if nothing bad is ranking? Can you get me a knowledge panel? Do I qualify for a Business Profile? How long does it take?
   - Yes, if your name search is thin, missing, or confusing. That is what Build is for.
   - No one can sell a knowledge panel. We can improve the accurate sources Google uses; Google decides.
   - Only if the business meets Google’s current rules. We will check and tell you.
   - Setup work starts after your scan and a written plan. Search engines decide what appears and when. We will not give a date for a result to move.
9. **CTA:** Get my free scan. Email pmb@protectmybrand.com.

**Related links (quiet):** Repair, Protect, `/lp/local-business` is for ads only — do not put it in the page nav.

**Meta title:** Build Your Google Presence | Protect My Brand  
**Meta description:** If your name or business barely appears in search, we help you show up accurately. Free presence scan. No promise of a knowledge panel.

---


### 4.5 Crisis `/services/crisis-response`

**H1:** If something just broke, talk to a person today.  
**Subline:** For sudden news, a viral post, or a result that is spreading now. This path starts with a conversation, not a form you have to finish first.

**Sections, in order:**

1. **Hero.** Primary CTA is **email or Book a call** (a person). Secondary: Get my free scan if they still want the report.
2. **When to use this:** a new article, a viral thread, a serious false claim, or a situation already in the press. If it can wait for a standard repair plan, use Repair instead.
3. **What we can do:** faster monitoring, publisher or platform outreach where a policy may apply, accurate response content, and introductions to legal counsel when a defamation question is involved (we are not a law firm).
4. **Limits:** We cannot stop every story. We cannot promise a takedown or a timeline. Legal strategy stays with attorneys.
5. **Starting price (if shown):** Crisis setup starts from $10,000, and severe cases can run up to $30,000, as already published on the live site. `[PLACEHOLDER: confirm any monthly Crisis retainer with Cody before publishing. Suggested only, see §12: $5,625 to $7,500/mo if the situation stays active, or step down to a Protect plan once the spike has passed.]`
6. **CTA:** Email pmb@protectmybrand.com with the subject “Crisis,” or Book a call. Response-time language only if Branden will keep it. Until then write: “Tell us it is urgent in the subject line. A person will reply.”

**Meta title:** Crisis Reputation Support | Protect My Brand  
**Meta description:** If a new story or post is spreading, talk to a person. We help you assess the result and choose a path. We do not promise a takedown.

---

### 4.6 Free Scan `/free-scan` and results `/thank-you`

This is the lead magnet and the main conversion path.

#### Entry

- Homepage and ads landers collect **name or business** only, then send the visitor here with the field pre-filled (`/?access=scan` must keep working and should redirect to `/free-scan` with the same pre-fill if you change the path).
- Headline: “Start your free scan.” On the Build page and `/lp/local-business`, use the presence-scan variant: “Start your free presence scan.”
- Supporting line (default): “We check public results and verify matches before showing findings. Your report is private.”
- Supporting line (presence variant): “We check what appears for your name or business, what is missing, and a recommended next step. Your report is private.”
- Repeat the promise: “Free scan. No sales call required. If we do not find a real problem, we will tell you.”
- Both variants use the **same working scanner** (same endpoint, same fields). See §13. Do not create a second API. If you need to mark the variant, confirm with Branden before adding a field; until then you may pre-fill the optional notes box with “Presence scan: check for a missing or unclaimed Business Profile and a thin name search.” only when the visitor came from Build or `/lp/local-business`.

#### Form (do not submit it in production while testing)

Use two steps so the first screen stays short.

**Step 1 (required):**

- Name or business (pre-filled when possible), `autocomplete="name"`, max 120 characters
- Email address, with the hint: “Your private report goes to this email — use a real one you check.”

**Step 2 (required location and consent; everything else optional):**

- City (required)
- State / region (required)
- Age range (required on the current form; keep until counsel says otherwise): Under 18, 18–24, 25–34, 35–44, 45–54, 55–64, 65+. Hint: “No birth date needed. This helps separate people with the same name.”
- Social profile or username (optional)
- Other names or nicknames (optional)
- Past cities (optional)
- Website or business domain (optional)
- Anything specific, URL or issue (optional, textarea, max 1000)
- Cloudflare Turnstile
- Consent checkbox (required): “I authorize Protect My Brand to search public web, news, legal, forum and social results for this scan and agree to the Privacy Policy and Terms.” (links open in a new tab)
- Submit: “Get my free scan”

Do not add hidden marketing checkboxes. Do not ask for a credit card. Do not require a phone number.

Connect to the existing intake API used by the current site (production host routes to the current Railway free-scan endpoint). Staging must use the staging endpoint and stay noindex. Never put intake tokens or Turnstile secret keys in browser code. The Turnstile site key may be public.

#### After submit

- If the API asks for email confirmation, show: “Check your email to start your free scan. The scan does not start until you click the link.”
- If the scan is accepted, go to `/thank-you`.
- Fire the **primary Google Ads conversion and the ChatGPT Ads lead event only after the scan is confirmed or actually started**, not merely because the form POST returned 200 if confirmation is still required. Use a stable `transaction_id` (the submission id) so events are not double-counted. See §9.

#### `/thank-you` (noindex, nofollow)

- **H1:** “Your deep scan is running.” If you have a first name in session storage and it is a simple given name, you may personalize: “Alex, your deep scan is running.”
- Tell them the report is aimed at about 20 minutes and will go to their email from pmb@protectmybrand.com (mention the spam folder).
- If you show progress, drive it from **real backend status** (queued, searching, verifying, building report). Do not run a 20:00 countdown that later claims “your report is on its way” whether or not it has been sent.
- Offer: you can close this page; the report still arrives by email.
- Secondary: Book a call or email, after the status message — never as a hard sell that replaces the report.
- No primary navigation needed; a quiet logo home link is enough.
- Meta: noindex. Do not add this URL to the public sitemap.

#### Report email (content the site should be consistent with)

The report should finish the explanation before any offer: what you verified, why it ranks, and which route applies (repair, protect, build, or crisis). Include source URLs and capture times. If the scan is clean, say so. Price and a plan can follow in the report or on a call, not in the ad that brought them here.

---

### 4.7 About `/about`

**H1:** About Protect My Brand.  
**Subline:** We help people and brands see what searchers find, verify what belongs to them, and then repair, protect, or build that presence. We will tell you if there is nothing to fix.

**Sections, in order:**

1. **Short company paragraph.** Protect My Brand is a Miami, Florida company (Protect My Brand LLC). We work on search results and online presence for individuals and businesses. Start with a free scan at protectmybrand.com.
2. **Founder.** Branden Condy, founder.  
   Photo: `[PLACEHOLDER: needs real photo from Branden]`.  
   Bio: `[PLACEHOLDER: needs a short bio from Branden, with only facts he can source]`.  
   Until the bio arrives, one sentence is enough: “Branden Condy founded Protect My Brand in Miami.” Do not repeat unverified claims from press wires or LinkedIn (for example revenue, follower counts, or “guarantee peace of mind”). Do not use “As seen in” for paid wire releases (GlobeNewswire, IssueWire). Those may be listed later on a press page as announcements, not as editorial coverage.
3. **What we will not do** (required): We do not promise removals, rankings, or dates. We do not post fake reviews. We do not invent testimonials or numbers. We do not sell work we cannot explain in writing.
4. **How we work:** the same three steps as the homepage, then a link to the four services.
5. **CTA:** Get my free scan. Email pmb@protectmybrand.com.

**Meta title:** About | Protect My Brand  
**Meta description:** Protect My Brand is a Miami reputation firm. We verify what searchers see, then repair, protect, or build your presence. Free scan. No guaranteed outcomes.

Optional later: `/about/branden-condy` if the bio and photo are strong enough for a Person page. Not required at launch.

---

### 4.8 Contact `/contact`

**H1:** Talk to Protect My Brand.  
**Body:**

- Email: pmb@protectmybrand.com (this is the public contact). We reply by email.
- Book a call: `[PLACEHOLDER: booking URL from Cody/Branden]`.
- Or start a free scan.
- “Everything is handled online. No walk-in location.”

Do not invent a street address, a second email, or a phone number. If Branden later wants a published phone number, add it here, in the header, and in click-to-call in one change.

A small optional form is fine (name, email, message) that emails the team, but mailto plus booking plus the scan is enough for launch. Do not auto-spam the visitor after they write in.

**Meta title:** Contact | Protect My Brand  
**Meta description:** Email pmb@protectmybrand.com, book a call, or start a free scan to see what page one says about you.

---

### 4.9 FAQ content

The five homepage questions in §4.1 are required and get FAQPage schema on `/`.

If you add more questions, put them on the relevant service page, not on the homepage. Useful extras (keep answers short, no promises):

- **Are you a law firm?** No. We can introduce you to counsel when a legal question comes up.
- **Will this show up in ChatGPT or Google AI?** We work to put accurate, citable pages on the record. No one controls what an assistant says. Protect can include periodic AI-answer checks.
- **Do I have to get on a call?** No. The scan does not require a sales call.
- **Can I cancel?** Paid plans are described as cancel anytime on the current site. Keep that only if billing still works that way. Terms must match.

---

### 4.10 Legal pages

Counsel should review final legal copy. Until a new review, migrate the substance of the current pages, with these fixes:

**`/legal/terms`**

- Title: Terms of Use. The current page was last updated 13 September 2026. Update the date when counsel revises it.
- Keep the “No guaranteed search outcome” section. Do not weaken it.
- Remove leftover wording about a “dashboard preview” if the in-browser dashboard is gone (the current live terms still mention it; the live site now sends people to a thank-you / email report).
- Add cancellation and refund language that matches what the site says (“cancel anytime”) and what checkout actually does.
- Add governing law, venue, and the legal entity (Protect My Brand LLC).
- Replace any odd line that tells people not to rely on website preview text if it conflicts with checkout; counsel should write a clean billing clause.
- Contact: pmb@protectmybrand.com.

**`/legal/privacy`**

- The current page was last updated 27 November 2026. Keep the description of scan data, public-source searches, providers, and “we do not sell personal information for money.”
- Name advertising and measurement partners actually used: Google Ads (including conversion and remarketing / audience tags if they still load), OpenAI ChatGPT Ads, and any GA4, Meta, or call-tracking tools you add.
- Add a cookie / Consent Mode notice consistent with `/legal/cookies`.
- Include a way to ask questions or opt out: pmb@protectmybrand.com.
- Flag the Under-18 age option for counsel.

**`/legal/cookies`**

- New short page: essential cookies, analytics, advertising measurement, how to opt out, link to Privacy.

Link Privacy and Terms from the scan consent line, the footer, and checkout or billing emails.

---

### 4.11 Off-nav segment landers `/lp/...`

These pages are for ads and email links only. **No main site navigation.** A logo that goes home, a privacy link in the footer, and the scan field are enough. One avatar per lander. Do not mix “fix bad press” and “build a presence” on the same lander.

**Shared structure (section order):**

1. **Topic hook** in the visitor’s language (from the keyword), not the price.
2. **One-field scan** + “Get my free scan” + the free-scan promise.
3. **Why past attempts fail, and the mechanism:** verify what is yours; remove what qualifies; push down the rest; or build what is missing.
4. **Why this is hard to do alone** (short): same-name matches, platform rules, and the need for accurate pages published consistently. This is a conditions block, not a scare block.
5. **Why Protect My Brand:** verified matches, the correct route, proof of every move with links, public starting prices if Cody is showing them, and “if nothing to fix, we will say so.” Do not claim control of Google or of AI answers.
6. **Honest timeline and limits.**
7. **Price later,** if shown at all — after the mechanism, compared with a cost they already know (a lost client, a month of not appearing) without scare copy. Or omit price and let the scan include it.
8. **Risk reversal:** free scan, no sales call required, cancel anytime on paid plans.
9. **Three proof items** only if real. Otherwise the same modest line as the homepage. Phone or email as secondary.
10. **Three short FAQ items** drawn from the homepage set, tailored in one phrase to the avatar.

**Word caps:** H1 12 words. Opening body 40 words before the form. Each mid-page block 50 words. No countdown, no stock language, no “last chance.”

**Lander-specific headlines and opening copy:**

**`/lp/repair`** (people searching for negative results)

- H1: See what page one says about you.
- Sub: If a result is hurting you, we first check that it is actually yours. Then we remove what qualifies, and work to push down the rest.
- CTA: Get my free scan.

**`/lp/executives`**

- H1: Investors and hires will search your name.
- Sub: Page one should match the work you do. We verify what is ranking, then repair, protect, or build the presence around your name.
- CTA: Get my free scan.

**`/lp/attorneys`**

- H1: What do clients find when they search your name?
- Sub: A review or an old mention can sit at the top of a lawyer search. We help you respond, correct what is wrong, and put accurate information first. We do not post fake reviews.
- Include a one-line compliance note: professional advertising rules vary by state; we will not ask you to break them.
- CTA: Get my free scan.

**`/lp/doctors`** (doctors, dentists, med spas)

- H1: Your name search should lead to you, not a mess of reviews and look-alikes.
- Sub: We help clinics and clinicians verify what belongs to them, request reviews the right way, and build a clear, accurate presence. No fake reviews. No use of patient information.
- CTA: Get my free scan.

**`/lp/creators`**

- H1: Make sure your real profile is the first thing people find.
- Sub: Impersonators and thin search results can confuse your audience. We help you claim handles, put a real hub in place, and watch for copycat pages.
- CTA: Get my free scan.

**`/lp/brands`**

- H1: Your brand name should lead to your store and real reviews.
- Sub: We verify what ranks for your name, work on copycats and complaint threads when a policy applies, and help accurate pages compete.
- CTA: Get my free scan.

**`/lp/local-business`** (no Google Business Profile / no presence)

This is the no-presence ads lander. Use the presence-scan variant of the free scan. Do not talk about burying negative articles on this page.

- **H1:** If you are not on Google, you are easy to skip.
- **Sub (max 40 words):** Many local businesses have no Business Profile, or one they never claimed. We check eligibility, help you get set up and verified, and build the accurate pages that should sit next to it. Google decides verification.
- **Mechanism (short):** A presence audit; Google Business Profile setup and cleanup when you qualify; branded search and profile pages; a monthly note with links. Knowledge-panel and AI-answer work only as accuracy support, never as a promised placement.
- **CTA:** Get my free scan (presence-scan copy). Secondary: email.
- **Limits:** We cannot promise a listing, a rank, a knowledge panel, or a date.
- **Price:** Only after Cody confirms §12, show Build Starter as a starting point ($1,500 setup + $497/mo, suggested). Otherwise: “Your presence scan includes the figure for your case.”
- Quiet link to `/services/build-visibility` and `/compare`. No main nav.

---

### 4.12 Compare us `/compare`

Footer only. Not in the main nav. The job is to help a visitor who is already comparing firms see published starting points, side by side, without talking down to anyone.

**H1:** How our plans compare.  
**Subline:** Starting prices from each firm’s own site, last checked 28 November 2026. Their quote for your case may differ. We do not promise a better ranking, a removal, or a date.

**Sections, in order:**

1. **Hero** + Get my free scan. One sentence: start with a sourced report, then see the figure for your case.
2. **Comparison table** — use only the verified figures and footnotes in §12. Columns: Service, Reputation Pros, Reputation X, Protect My Brand (suggested, only after Cody confirms; until then show a dash or “Quoted after your scan”). Include the check date and source URLs as footnotes, not as attacks.
3. **How we work differently (facts only, no disparagement):**
   - A free scan that leads to a private report with links, dates, and ranks. No sales call required. If nothing needs work, we say so.
   - AI-answer checks are included in Protect and Repair plans (this is monitoring and source work, not a claim that we control what an assistant says).
   - A written monthly scorecard with sources and dates.
   - A dedicated Build / Google Fix path for people and businesses with little or no presence, not only a repair campaign.
   - Month-to-month plans (Reputation Pros also publishes “cancel anytime”; Reputation X publishes that it does not lock clients into long-term contracts — say this fairly).
   - Transparent scope in writing before you pay.
4. **Limits:** Do not say they overcharge, that they are slow, or that they hide fees. Do not use invented review scores or “#1” claims. Do not compare Wikipedia packages unless PMB actually sells the same work. If a cell has no published comparable, write “No public price for this exact service.”
5. **CTA:** Get my free scan. Email pmb@protectmybrand.com.

**Meta title:** Compare Plans | Protect My Brand  
**Meta description:** Published starting prices from Reputation Pros, Reputation X, and Protect My Brand, last checked 28 November 2026. Free scan. No promised ranking or date.

A short “Compare plans” link can also sit at the bottom of the Repair and Build service pages, pointing here.

---

## 5. Design direction

The site should feel like a $100M firm wrote a short, careful letter: premium, calm, and expensive in the spacing — not in decoration. Think of a well-set law or private-client page, not a fear-based “reputation repair” landing page and not a neon startup.

### 5.1 Layout and spacing

- Mobile-first. Design the 360–390px column first, then the desktop.
- A single reading column for text (about 640–720px). Service cards may be two-by-two on desktop, one column on mobile.
- Generous vertical space: 64–96px between homepage sections on desktop, 40–56px on mobile. Section headings have room above them.
- Padding inside cards 24–32px. Corner radius 12–16px. Hairline borders, no heavy drop shadows, no gradients that feel like a dashboard, no glow.
- The header is thin and stays readable. On small screens, collapse the text links into a simple menu; keep “Get my free scan” visible.
- No horizontal overflow. No text smaller than 12px. Decorative stamps and 9px labels are not allowed.

### 5.2 Typography

- One type family, high quality, self-hosted (do not depend on a render-blocking Google Fonts request in production). A refined grotesque in the same vein as the current Inter is acceptable; a slightly more premium sans (for example a well-licensed Neue Haas- or Grotesk-style face) is better if you have the license. Do not mix a third display font.
- Headlines: tight tracking, semibold or bold, line-height about 1.1–1.15. H1 on home in a large but controlled size (roughly 40–56px mobile, 56–72px desktop). No all-caps H1.
- Body: 16–18px, line-height about 1.5, regular weight. Muted body color, not pure gray on white that fails contrast.
- UI labels (form labels, nav): 13–14px medium. Buttons: 14–16px medium, sentence case is fine; the primary CTA may be “Get my free scan.”
- Do not use italics for whole paragraphs. Do not use underline except on links.

### 5.3 Color

Stay close to the current brand, cleaned up:

- Paper: near-white (`#FFFFFF` or a very slight warm or cool off-white, not muddy).
- Ink: near-navy / ink (`#07111D` or similar).
- Secondary text: a darker slate that still passes WCAG AA against paper.
- Primary action: a clear, solid blue (the current site already uses a strong blue button). One blue, used for buttons, links, and focus. Do not introduce a second accent unless it is a very quiet utility color.
- Borders: `#E3EAF2` or similar.
- Success / warning / danger: only for form states and real status, never to scare the visitor about their reputation.
- Dark footer is optional; a light footer with a thin rule is calmer and more premium. If you use a dark band, keep it for the final CTA only and check contrast.

Do not use red outlines, “COMPLAINT FOUND” stamps, or panic colors in marketing previews.

### 5.4 Imagery and UI chrome

- Prefer a real founder photograph, real (consented) report screenshots, and simple diagrams of the three steps.
- `[PLACEHOLDER: needs real asset from Branden]` for the founder photo and any report screenshot. Until then, a typographic hero with the scan field is better than stock photography of gavel-and-keyboard, crying executives, or shattered glass.
- Any search-result preview must be labeled “Sample” or “Illustrative.”
- No stock “five star” graphics that imply reviews you do not have.
- Logo: keep the existing shield-and-check mark unless Branden supplies a new one. Favicon and apple-touch-icon required. Open Graph image 1200×630, showing the name and a short line, no fake review scores. The current `og.png` may be reused or replaced with a sharper version in the same spirit.
- Icons: simple monochrome line icons, if any. Do not use emoji in the UI.

### 5.5 Motion and forms

- Almost no motion. If you fade or slide, keep it under 200ms and honor `prefers-reduced-motion`.
- Forms: large click targets (44px minimum), visible labels (not placeholder-only), a clear error summary, and a visible focus ring.
- Buttons: solid primary, quiet secondary. One primary per view.

### 5.6 Performance and quality budget

- Homepage should stay light. Aim for under 200 KB of initial HTML+CSS+JS excluding the font, and a hero image under 80 KB if you use one. The current site is already small; do not make it heavier without a reason.
- Self-host the font; subset it.
- Lazy-load anything below the fold.
- Pass Core Web Vitals on mobile. Target LCP under 2.5s on a mid-range phone.
- WCAG AA contrast, keyboard access, visible focus, form labels, and `alt` text on meaningful images. Decorative images get empty alt.
- 404 page: branded, short, with a link home and to the free scan — not a plain text error.

---

## 6. Proof stack

Social proof is earned, then shown. Until it is earned, the site stays quiet and confident.

| Asset | Status to assume at build time | How to implement |
|---|---|---|
| On-site testimonials | None unless Branden supplies them | `[PLACEHOLDER: needs real asset from Branden]` — real name or consented initials, real words, date. Never invent. |
| Trustpilot / Google / BBB widgets | Not confirmed | Add only after a real profile exists and Branden asks. No mock stars. |
| Before/after SERP screenshots | None | Only with written client consent, dated captures, and anonymization as requested. Never composite or fake a SERP. |
| Founder photo | Not on the current site | `[PLACEHOLDER: needs real photo from Branden]` |
| Founder bio facts | Limited, verified: founder, Miami | `[PLACEHOLDER: needs a short sourced bio from Branden]` |
| Press logos | Wire releases exist (GlobeNewswire, IssueWire). That is not editorial coverage | Do not put an “As seen in” logo bar for wire services. A later /press page may list them as announcements. |
| Client logos | None | `[PLACEHOLDER: needs written permission and artwork from the client]` |
| Statistics (“10,000 clients,” “#1,” conversion rates) | None you may invent | Publish only measured numbers with a date and a source (for example “scans completed in 2026”). If you do not have the number, omit it. |
| Awards and certifications | None confirmed | Omit. |

**Hard rule:** never invent reviews, testimonials, star ratings, client logos, press logos, case results, knowledge-panel screenshots, or statistics. A missing proof block is better than a fake one. The builder agent will be considered to have failed this brief if it fabricates any of the above.

---

## 7. Compliance and copy rules

- **No guarantees** of removal, suppression, ranking, publication, a knowledge panel, an AI-answer change, or a timeline. A disclaimer in the Terms does not cure a headline that over-claims. The net impression of the page must be honest.
- **Standard wording:** “Remove what qualifies, push down the rest.” You may also write “remove what can be removed, and push down the rest.” Do not write “we bury it,” “we will get it taken down,” “we control Google,” or “we make ChatGPT say what you want.”
- **No fear or urgency copy:** no countdown clocks, no “stock is running out,” no “last chance,” no red complaint stamps, no threat that the visitor’s life will collapse. A factual line is allowed: “The next person who searches your name will see whatever is there now.”
- **No fake reviews** and no marketing that implies you sell them.
- **Free-scan promise** stays intact, word for word, on the homepage, Free Scan page, and landers.
- **Prices and cancel language** must match Terms and checkout. Do not say “cancel anytime” if billing does not allow it.
- **CAN-SPAM** for any email the product sends: a real physical address (confirm with Branden; do not invent one), a working unsubscribe for marketing mail, accurate from-lines, and no deceptive subject lines. Transactional report email is the report, not a pitch deck.
- **Privacy and Terms** must list the tracking tools actually on the site (see §9). Add a cookie banner and Consent Mode if you load ads or analytics cookies. Do not load non-essential pixels before consent where that is required.
- **Professional verticals** (attorneys, doctors, med spas): no claims that break advertising rules; no patient or client data in examples; no fake reviews.
- **Minors:** do not market the service to children. Flag the Under-18 form option for counsel.
- **Accessibility and honesty in UI:** sample previews are labeled as samples. Status pages do not pretend a report has been sent if it has not.

---

## 8. SEO and AI-search build requirements

- **Unique title and meta description** on every indexable page (drafts are in §4). Title roughly 50–60 characters where possible; description under 160. Exception: the Home title and Home `og:title` must be the locked tagline in §2, even though it runs longer than 60 characters.
- **Self-referencing canonical** on every indexable page, using `https://www.protectmybrand.com` and the final path (no `.html` duplicates).
- **Open Graph and Twitter** tags on every indexable page: title, description, url, type `website`, image `https://www.protectmybrand.com/og.png` (or the new OG asset). Add twitter:title and twitter:image as well.
- **One H1** per page.
- **`llms.txt`** at `https://www.protectmybrand.com/llms.txt` — a short, factual summary of the company, the four services, the free scan, the contact email, and links to `/about` and the service pages. No invented claims.
- **robots.txt:** allow crawling of public pages; disallow `/thank-you` if useful; declare the sitemap. Do not block ordinary AI or search crawlers on public pages.
- **XML sitemap:** all indexable pages, with lastmod. Omit `/thank-you`, staging, and empty pages. Submit it in Search Console after launch.
- **JSON-LD:**
  - `Organization` on all pages (or at least Home and About): name Protect My Brand, legal name Protect My Brand LLC, url, logo, email `pmb@protectmybrand.com`, address as a Miami, Florida organization (no invented street line; add a street address only if Branden supplies one), `sameAs` only for profiles that actually exist (the LinkedIn company page may be added when you confirm the URL).
  - `WebSite` on Home, with the scan or site search if relevant.
  - `Service` on each of the four service pages.
  - `FAQPage` for the five homepage questions (and service-page FAQs if present).
  - `Person` for Branden on About, only with facts he has approved, plus `sameAs` for his real profiles.
- **Performance budget:** see §5.6.
- **Accessibility:** WCAG AA, as in §5.6. Language attribute `lang="en"`.
- **Clean URLs:** no `.html` in new links. Keep old `.html` addresses working via redirects (§10).
- **Heading and alt text:** descriptive, not keyword stuffing.
- **AI-search readiness on this site itself:** clear About, FAQ, and service pages; schema with sameAs; llms.txt; fast pages; no accidental `noindex` on public pages. Optional later: a short methodology paragraph on About. Do not claim you can control AI answers about clients or about PMB.

---

## 9. Tracking

Implement with a tag manager or a single shared head snippet on **every** public page (the current site is uneven: some pages have no tags). Staging and preview hosts must **not** fire production conversions.

| Layer | Spec |
|---|---|
| Google tag / GA4 | Add a GA4 property (ID from Cody). Events: `view_service`, `start_scan`, `scan_step_1`, `scan_submitted`, `scan_confirmed`, `report_viewed`, `book_call_click`, `booking_confirmed`, `phone_click`, `outbound_social`. Mark `scan_confirmed`, `booking_confirmed`, and `phone_click` as key events. |
| Google Ads | Keep account tag **AW-16453829164**. Primary lead conversion: **AW-16453829164/OSawCO70iYIdEKyE5qU9**, event `conversion`, with `transaction_id` set to the scan submission id. **Fire this only on a confirmed or actually started scan**, not on a submission that still requires email confirmation, and not on mere page views of `/thank-you` if the scan was not accepted. Add separate conversions later for call-click, 60-second calls, booked calls, and closed-won (offline import via gclid). Use Enhanced Conversions (hashed email) only as already disclosed in Privacy. Use Consent Mode v2 if you show a consent banner. |
| ChatGPT Ads pixel | Keep the existing OpenAI pixel, init with pixelId **Uv7pSuyUxnPS3AhEBAmaQ3**, on **every** public page (not only Home). Fire `lead_created` / `customer_action` on the same confirmed-scan moment, with an event id that matches the submission id. Production host only. |
| Meta pixel | Add only when Cody is ready to run Meta ads or retargeting. Use pixel + Conversions API if added. Trigger the lead event on confirmed scan, not on form start. Consent-aware. |
| Call tracking | If a phone number is published, use dynamic numbers by source (Google Ads, ChatGPT Ads, organic, partners), a disclosure if calls are recorded, and a Google Ads call conversion at 60 seconds or more. Until a number is published, skip this. |
| UTMs | Persist `utm_*`, `gclid`, `gbraid`/`wbraid` if present, and landing path in first-party storage and in the intake record. |
| Clarity or Hotjar | Optional, with form fields masked. Consent-aware. |
| CSP | The current host has a strict Content-Security-Policy. Update it in the same deploy as every new tag origin (GA4, Meta, call tracking, consent vendor, booking embed). A missed CSP entry will silently block the tag. |
| QA | Test with Tag Assistant and a **staging** scan. Confirm production conversions do not fire on staging. Confirm `/pricing` and service pages all load the shared snippet. A weekly check after launch that ads conversions roughly match accepted scans. |

Do not add extra pixels “just in case.”

---

## 10. Migration and redirects

The new site replaces a live Vercel site. Preserve paths that already have links, ads, or sitemap entries.

**Canonical host:** `https://www.protectmybrand.com`. Keep HTTPS, HSTS, and the apex-to-www redirect (currently a 308). Do not change this behavior.

**Map and 301 (or equivalent permanent redirect) at least:**

| Current URL | New URL |
|---|---|
| `/` | `/` |
| `/pricing` and `/pricing.html` | The service pages, or `/pricing` if you ship that page; if you do not, send both to `/` with starting prices on service pages, or to the Repair page. Prefer keeping `/pricing` as a short page or a 301 to `/services/reputation-repair#pricing` so old links do not die. |
| `/index.html` | `/` |
| `/privacy.html` | `/legal/privacy` |
| `/terms.html` | `/legal/terms` |
| `/contact.html` | `/contact` |
| `/thank-you` and `/thank-you.html` if present | `/thank-you` |
| `/dashboard.html` (currently redirects toward thank-you) | `/thank-you` |
| `/online-reputation-repair.html` | `/services/reputation-repair` |
| `/remove-negative-google-results.html` | `/services/reputation-repair` (or a short section on that page). Keep a 301; this URL is already in the sitemap. |
| `/business-brand-protection.html` | `/services/build-visibility` or `/lp/brands` — prefer `/services/build-visibility` for the old public sitemap URL. |
| `/reputation-monitoring.html` | `/services/reputation-monitoring` |
| `/?access=scan` | Must keep working. Redirect to `/free-scan` and preserve query values you need. |

Also carry over `/robots.txt` and `/sitemap.xml` (new contents, same locations). `/og.png` and `/favicon.ico` should remain valid or redirect to the new assets.

**Other notes:**

- Re-test one real scan end to end on staging, then one carefully on production after launch (only with permission).
- Keep the intake API contract or ship the new front end against a versioned API. Staging stays noindex and on its own host.
- After launch, submit the new sitemap in Search Console and watch coverage and 404s for 30 days.
- Press releases already link to the site root; do not change the root URL.

---

## 11. Acceptance checklist

The build is not done until all of the following are true:

**Clarity and lean scope**

- [ ] Homepage has exactly the six sections specified, and no extra marketing blocks in the main column.
- [ ] A stranger can tell what the company does from the four cards alone.
- [ ] Main nav has only the items in §3.1. Landers are off-nav.
- [ ] Word caps are respected (trim copy rather than add).
- [ ] No empty pages are in the sitemap or the nav.

**Copy and compliance**

- [ ] The locked tagline appears in the header or footer, the Home `<title>`, and Home `og:title`, word for word: “Protect My Brand: your name, fixed and built in Google and AI search.”
- [ ] Hero uses the approved H1, subline, and “Get my free scan” CTA, plus the free-scan promise word for word.
- [ ] No guarantee of removal, ranking, knowledge panel, AI answer, or date anywhere (including metadata, OG, and alt text).
- [ ] “Remove what qualifies, push down the rest” (or the allowed variant) is the repair wording.
- [ ] No fear stamps, countdowns, or last-chance copy.
- [ ] Forbidden words list in §2.2 is clean.
- [ ] No invented reviews, logos, stats, or results. Placeholders are labeled, not faked.
- [ ] Prices that appear are explicitly approved by Cody. Suggested figures in §12 are not silently published. The live $498/mo Repair headline is not reused on the new site unless Cody keeps it.
- [ ] Terms, Privacy, and Cookies match the actual tools and the cancel policy.

**Design and quality**

- [ ] Mobile-first, no overflow at 390px, type at least 12px, AA contrast, keyboard focus, form labels.
- [ ] Premium, calm visual system as in §5. Self-hosted font. Fast homepage.
- [ ] Branded 404. Favicon and apple-touch-icon. OG image.
- [ ] `prefers-reduced-motion` honored.

**SEO and AI**

- [ ] Unique titles, descriptions, canonicals, OG tags.
- [ ] Organization, WebSite, Service, FAQPage schema. Person schema only with approved facts.
- [ ] `llms.txt`, `robots.txt`, XML sitemap (no thank-you page).
- [ ] Public pages are indexable; `/thank-you` is noindex.

**Scan flow and tracking**

- [ ] The existing Railway free-scan integration still works end to end (see §13): same endpoints, same payload fields, Turnstile, email-confirm step, thank-you email delivery.
- [ ] Homepage field pre-fills `/free-scan`. `/?access=scan` still works. Build and `/lp/local-business` use the presence-scan copy on the same scanner.
- [ ] Two-step form, Turnstile, consent links, no card required.
- [ ] Thank-you page is noindex and does not fake a completed report with a timer.
- [ ] Shared tracking snippet on every public page.
- [ ] GA4 events fire as specified.
- [ ] Google Ads conversion AW-16453829164/OSawCO70iYIdEKyE5qU9 fires only on confirmed or started scans, with transaction_id, and not on staging. It does not fire when the API only queued an email-confirmation link.
- [ ] ChatGPT Ads pixel is sitewide and the lead event uses the same confirmed-scan rule.
- [ ] UTMs and gclid persist into intake only in a way Branden confirms the API will accept.
- [ ] CSP still allows the production and staging Railway hosts, Turnstile, Google tags, and the ChatGPT Ads pixel, plus any new vendor added in the same deploy.
- [ ] `/compare` is factual, dated, and free of disparaging claims.

**Migration**

- [ ] All redirects in §10 are in place, including `.html` URLs and apex-to-www.
- [ ] One staging end-to-end scan has been tested (without treating it as a production lead).

**Open decisions**

- [ ] Tagline is locked and in use. Pricing display, booking URL, and proof assets have either been decided by Cody or are still using the defaults and placeholders in this brief.

---

## 12. Competitive pricing (suggested — do not publish until Cody confirms)

Goal: take share from Reputation Pros and Reputation X by being **noticeably less expensive, not cheap-looking**, and clearer about proof, scope, and start time. Target about **20–30% under** the comparable published monthly retainer. All PMB figures in this section are **suggestions** for Cody. The website builder must not print them until they are approved.

Checked on 28 November 2026 (America/Chicago) from each firm’s own pages.

### 12.1 Verified competitor prices

**Reputation Pros** (public pricing section on reputationpros.com):

| Published tier | Monthly | Setup | What the page lists |
|---|---|---|---|
| Essential | $3,000/mo | No setup fees; cancel anytime | 2 search terms; 5 authority articles/mo; 1 premium placement/mo; 12 backlinks/mo; quarterly press releases; monthly report |
| Growth | $5,000/mo | Same | 3 search terms; 10 articles; 2 premium placements; 24 backlinks; bi-monthly press; monthly report |
| Elite | $7,500/mo | Same | 5 search terms; 10 articles; 3 premium placements; 36 backlinks; monthly press; monthly report + call |
| VIP | $10,000+/mo | Same | 7 search terms; 10 articles; 5 premium placements; 50 backlinks; monthly press; monthly report + Slack/WhatsApp |

**Reputation X** (https://www.reputationx.com/pricing). The page says these are sample investments and that pricing may vary.

| Published offer | Starting price | Notes from their page |
|---|---|---|
| Search Engine Results Repair — Targeted Suppression | From $3,000/mo | 1–2 negative results on page one |
| Search Engine Results Repair — Full Suppression | From $5,000/mo | Multiple negatives; removal where possible |
| Search Engine Results Repair — Enterprise | From $10,000/mo | Complex, multi-keyword, multi-language |
| Reputation SEO — Core / Authority / Ongoing | From $3,000 / $5,000 / $2,000/mo | Typical project about six months |
| Knowledge Panel — Development / Comprehensive / Ongoing | From $3,000 / $5,000 / $2,000/mo | Typical project about six months |
| Reputation Protection (“firewall”) — + ongoing | From $3,000 / $5,000 / $2,000/mo | Build assets before negatives appear |
| Reputation Marketing | From $3,500/mo | Brand building |
| Generative Engine Optimization / AI misinformation | From $3,000/mo | Separate GEO and correction retainers |
| Reputation Strategy audit | From $2,500 one-time | |
| Custom campaigns | From $8,000/mo | |
| Wikipedia editing / creation | From $3,000/mo (comprehensive from $5,000; ongoing from $2,000) | Monitoring-only from $750/mo |
| FAQ range | ORM campaigns typically $3,000 to $20,000+ per month | They offer project-based and monthly work and say they do not lock clients into long-term contracts; most campaigns take 6–12 months |

Do not treat Wikipedia packages, or X’s $750/mo Wikipedia monitoring, as the same product as PMB Repair or Protect.

### 12.2 How the 20–30% rule was applied

- **Repair** is the head-to-head product against Pros packages and X Search Engine Results Repair. Suggested monthly fees are **25% under** the matching published retainer (the middle of the 20–30% band).
- **Setup on Repair:** Pros publishes “no setup fees.” X does not publish a repair setup fee. To stay inside a 20–30% year-one total, suggested Repair plans use **$0 setup**. A modest setup of $1,500 on Core still lands about 21% under a $36,000 year at Essential / Targeted. A $2,500 setup plus $2,250/mo would be only about 18% under and is not recommended if the goal is to stay in the 20–30% window.
- **The live $498/mo Repair price** is about 83% below the $3,000/mo entry retainers. That is ridiculously cheaper, not noticeably cheaper, and can make the work look like a different (weaker) product. Suggestion: retire $498 as the Repair headline. Do not use it on the new site unless Cody explicitly keeps it.
- **Build / Google Fix** is a **different, lighter scope** than a $3,000/mo suppression or SEO campaign (Business Profile, profiles, branded search, accuracy work — not a full negative-suppression retainer). Cody’s starting point is kept, with one consistency check: Authority year one ($7,500 setup + 12 × $1,997 = $31,464) is about **25% under** X Reputation Marketing at $3,500/mo ($42,000 year one), and a little under X Core Reputation SEO at $3,000/mo ($36,000 year one). Starter and Pro stay cheaper because the scope is narrower; do not advertise them as “the same campaign, 80% off.”
- **Protect** has no published monitor-only twin at Pros. X’s closest ongoing add-on after a campaign is $2,000/mo; X’s “Reputation Firewall” campaign starts at $3,000/mo and is a build, not a watch plan. Suggested Protect prices are for monitoring + AI-answer checks + a scorecard, and the top watch plan sits about 25% under that $2,000/mo ongoing add-on.
- **Crisis** setup of $10,000–$30,000 is already published on the live PMB site. Pros and X do not publish a one-time crisis setup we can undercut fairly. Suggested follow-on monthly, if the situation stays active, sits about 20–30% under X custom campaigns from $8,000/mo.

### 12.3 Suggested PMB prices

| PMB service | Closest verified comparable | Suggested PMB price | Year-one math (suggestion) | Why this is the better buy (facts only — no disparagement) |
|---|---|---|---|---|
| Repair Core | Pros Essential $3,000/mo; X Targeted Suppression from $3,000/mo; both $0 published setup | **$2,250/mo, $0 setup** (25% under $3,000) | $27,000 vs $36,000 (25% under) | Proof-first free scan with links, dates, and ranks, no sales call required; if nothing needs work, we say so; AI-answer checks included; written monthly scorecard with sources; month to month; faster start (report aimed at about 20 minutes) |
| Repair Plus | Pros Growth $5,000/mo; X Full Suppression from $5,000/mo | **$3,750/mo, $0 setup** (25% under $5,000) | $45,000 vs $60,000 (25% under) | Same as Core, with a wider scope (more terms and assets). Still a written plan and proof of every move |
| Repair Intensive | Pros Elite $7,500/mo | **$5,625/mo, $0 setup** (25% under $7,500) | $67,500 vs $90,000 (25% under) | Same proof standard, plus a tighter review cadence (monthly scorecard and a call if Cody will staff it) |
| Repair Private | Pros VIP $10,000+/mo; X Enterprise from $10,000/mo (custom ORM up to $20,000+/mo) | **From $7,500/mo** (25% under $10,000); custom above | Quoted | For heavier or multi-name cases. Quote in writing. Do not claim we match every X enterprise add-on |
| Protect | No Pros monitor-only price. X ongoing protection add-on from $2,000/mo (different from the $3,000/mo firewall campaign) | **$497/mo** (one name or brand) | — | Search, news, reviews, and AI-answer checks; human verification of matches; monthly change log. This is a watch plan, not a $3,000/mo build |
| Protect Plus | Same caveat | **$997/mo** | — | More terms, reviews, and a monthly scorecard |
| Protect Executive | X ongoing protection add-on from $2,000/mo | **$1,497/mo** (~25% under $2,000) | $17,964 vs $24,000 if compared to that add-on | Higher-frequency AI-answer checks and a named monthly scorecard. Still not X’s $3,000/mo firewall campaign — do not say it is |
| Build Starter (Google Fix) | No same-scope public twin. X strategy audit from $2,500 one-time is the closest setup anchor, not a retainer match | **$1,500 setup + $497/mo** (Cody’s starting point, kept) | $7,464. Not 20–30% under a $3,000/mo SEO or suppression retainer, because the scope is lighter | For no or thin presence: Business Profile setup/cleanup when eligible, core profiles, a bio or company page, and a monthly note. Say that plainly |
| Build Pro | Narrower than X Core SEO / Marketing from $3,000–$3,500/mo | **$3,500 setup + $997/mo** (Cody’s starting point, kept) | $15,464 | Adds branded-search buildout, press or placement outreach, schema / entity work, and AI-answer checks. Still a presence plan, not full suppression |
| Build Authority | X Reputation Marketing from $3,500/mo ($42,000 year one); X Core SEO from $3,000/mo ($36,000 year one) | **$7,500+ setup + $1,997/mo** (Cody’s starting point, kept) | $31,464, about 25% under $42,000 marketing, and a little under $36,000 SEO | Broader authority, entity, and (when in plan) multilingual work. No knowledge-panel promise |
| Crisis | Live PMB setup $10,000–$30,000. X custom campaigns from $8,000/mo; no published one-time crisis fee at Pros or X | **Keep setup from $10,000, severe cases up to $30,000.** Suggested follow-on **$5,625–$7,500/mo** if work stays active (~20–30% under $8,000); otherwise step down to Protect | Setup is already public | A person answers. No promised takedown or date. Legal questions stay with counsel |

**Shared “why we’re better” points to use (only if they stay true at delivery):**

- Proof-first free scan: a private report with links, dates, and ranks, and no sales call required. (Pros leads with a free 30-minute consultation. X leads with a free assessment and tools. Describe our path; do not mock theirs.)
- If nothing needs work, we say so.
- AI-answer checks included in Protect and Repair (monitoring and source work, not a claim that we replace X’s separate GEO retainer).
- Written monthly scorecard with sources and dates.
- Faster start: the report is aimed at about 20 minutes.
- Month to month, with a written scope, before you pay.
- A dedicated Build / Google Fix path for people who have no presence yet.

### 12.4 What the builder does with these numbers

- Wait for Cody’s confirmation before any public price.
- Once approved, show **starting prices** on the matching service page, and the comparison table on `/compare`.
- Always add: “Your scan includes the figure for your case. Plans are month to month. Results vary.”
- Do not use strikethrough “their price / our price” art, countdown discounts, or “cheapest” claims.

---

## 13. Scanner integration (must keep working)

The current site already has a **working free scanner** that emails a real report. The rebuild must keep that system. Do not replace it with a mock form, a new vendor, or a “we will email you” page that does not call the existing API. This section is from a **read-only** pass over the public site on 28 November 2026 (`config.js?v=36`, `app.js?v=live-42`, Home, Pricing, and `/thank-you.html`). **No form was submitted and no write endpoint was called.** Anything that happens only on the server is flagged.

### 13.1 Where it lives today

- **Site host:** Vercel, canonical `https://www.protectmybrand.com`.
- **Homepage:** one-field form `#quickScanForm` (input `#scanQuery`, name `query`) opens the modal `#scanDialog`. Nav and many CTAs use `/?access=scan`, which opens the same modal with an empty name field.
- **Full form:** `#deliveryForm` inside `#scanDialog` (also present on `/pricing`).
- **Scripts:** `config.js` then `app.js`. Keep equivalent config + client logic, even if you restyle the UI.
- **Thank-you:** `thank-you.html` (keep `/thank-you` and `/thank-you.html`). This page is display only: it reads `sessionStorage` and runs a 20-minute timer. It does **not** call the API. The report is emailed by the backend.

### 13.2 Endpoints (do not change hosts or paths without Branden)

Production and staging are separate Railway services, chosen by hostname in `config.js`.

| Use | Method | Production URL | Staging URL |
|---|---|---|---|
| Start a scan (intake) | `POST` JSON | `https://fabulous-comfort-production-e923.up.railway.app/public/free-scan` | `https://fabulous-comfort-staging.up.railway.app/public/free-scan` |
| Read scan session | `GET`, header `Authorization: Bearer <scan_session_token>` | `…/public/free-scan/session` | same path on the staging host |
| Retry a scan | `POST`, same Bearer header | `…/public/free-scan/retry` | same path on the staging host |

Hostname routing in current `config.js`:

- Production API if host is `protectmybrand.com` or `www.protectmybrand.com`.
- Staging API if host is `pmb-v2-staging.vercel.app` or `protect-my-brand-private-scan.yuhyuhyee.chatgpt.site`.
- Any other host gets an empty `intakeUrl` (preview-only; no live scan).

Comments in `config.js` say: never put `PMB_INTAKE_TOKEN`, `TURNSTILE_SECRET_KEY`, or other server secrets in browser code. The Turnstile **site** key is public.

**Cloudflare Turnstile site key (public):** `0x4AAAAAAE8MZL4QMVhZkYA6`. Widget script: `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`. Cloudflare currently allows the production hostnames and `pmb-v2-staging.vercel.app`. A new production or staging hostname needs a Turnstile allowlist update — **needs Branden**.

**Content-Security-Policy** on the live site already allows those Railway hosts, Turnstile, Google tag/ads, and the ChatGPT Ads pixel (`bzrcdn.openai.com` / `bzr.openai.com`). Keep those `connect-src` / `script-src` / `frame-src` entries, and add any new tag origin in the same deploy.

### 13.3 Intake request payload (exact fields)

`POST` `/public/free-scan` with `Content-Type: application/json` and this body (no auth header on intake):

```json
{
  "display_name": "<subject>",
  "business_name": null,
  "intake_version": 2,
  "age": null,
  "age_range": "<age_range value>",
  "social_profile": "<string or null>",
  "specific_issue": "<notes, may be empty>",
  "primary_concern": "",
  "concerns": ["bad_reviews", "arrest_court", "old_news", "explicit_content", "negative_articles"],
  "handles": [],
  "city": "<city or null>",
  "state": "<region or null>",
  "email": "<email>",
  "website_domain": "",
  "submission_id": "<client-generated UUID>",
  "client_request_id": "<client-generated UUID, reused on retry>",
  "captcha_token": "<Turnstile token or null>",
  "search_consent": true
}
```

Notes from the current client:

- `intake_version` is `2`. Do not drop it.
- `business_name` is always `null`. `age` is always `null`. `handles` is always `[]`. `primary_concern` is always `""`. `concerns` is the fixed list above (the form tells people every scan covers those topics). `website_domain` is sent as `""`; the optional website answer is appended inside `specific_issue` as `Website or business: …`.
- `specific_issue` is optional typed notes, then optional lines for `Other names: …` and `Past cities: …`, joined with newlines, max 1,000 characters.
- `search_consent` must be `true` (required checkbox).
- `submission_id` is a new UUID each time the flow is opened. `client_request_id` is reused if the same filled form is retried after a failed intake, so the backend can de-dupe. The client retries the intake POST once on a network error.
- Do not add undeclared fields (UTM, landing page, scan variant) until Branden confirms the API will accept them. **Needs Branden.** Until then, you may pre-fill the optional notes box for the presence-scan variant as described in §4.6, and store UTMs in first-party storage for later.

### 13.4 Form fields the UI must keep

Required: `subject` (name or business, max 120), `email`, `city` (max 120), `region` (state / region, max 120), `age_range` (`under-18`, `18-24`, `25-34`, `35-44`, `45-54`, `55-64`, `65+`), `search_consent`, Turnstile token, submit.

Optional: `social_profile` (max 500), `other_names` (max 200), `past_cities` (max 200), `website_or_business` (max 200), `specific_issue` (max 1000).

A first short step (name + email) then the rest is fine, as long as the POST still sends the same JSON. Do not require a phone number or a card. Consent and Privacy / Terms links stay required.

### 13.5 Flow after submit

1. If Turnstile is missing, block submit and ask the visitor to complete the security check.
2. `POST` the payload to the intake URL for that hostname.
3. If the HTTP response is not OK, show an error and do **not** fire ads conversions. Map visible errors from the JSON `error` code when present: `captcha`, `bad-input`, `rate-limit`, `scan-session`, `network`, `scan-timeout`, `scan-failed`, `retry-limit`, `retry-expired`, `budget`, `scan-session-required`.
4. If the JSON has `confirmation_required === true`, or `verification_required === true` with no `scan_session_token`, show the confirm-email step: “We sent a confirmation link to {email}. Open it to start your free scan. The scan does not start until you click the link.” (If `duplicate === true`, say a link was already sent.) **Do not fire the Google Ads or ChatGPT lead conversion at this step.**
5. If the scan is accepted (`scan_session_token` and `request_id` present), go to `/thank-you`. On the current production path (`scanFirst: true`), the client does this immediately and does not poll the session on the form page. Keep that behavior unless Branden wants the session poll restored.
6. If `duplicate === true` and confirmation is not required, go to `/thank-you` (same as today).
7. `/thank-you` is noindex. Tell the visitor the private report is aimed at about 20 minutes and will be emailed from `pmb@protectmybrand.com` (mention the spam folder). They can close the page. Prefer real backend status if Branden can expose it; do not claim the report has been sent just because a timer hit zero.

**Email confirmation and report generation (server-side — needs Branden / builder access):**

- Who sends the confirmation email, the link URL, and what happens when it is clicked, are not in the public JS.
- How the report is generated (which search providers, which models, which queue), how it is emailed (Resend, SES, or something else), the from-address setup beyond the thank-you copy, and any `PMB_INTAKE_TOKEN` or other server auth, are not in the public JS.
- The in-browser dashboard was removed. Comments in `app.js` say the report is emailed and the dashboard should not be resumed. Session and retry endpoints still exist and are used from the retry-error path (`GET /session` expects `session_authorized === true` and a `scan` object or payload with a `status` of `completed`, `verification_incomplete`, or `failed`).

### 13.6 When conversions fire

Live `app.js` today fires both events as soon as the intake `POST` returns HTTP OK, **including when confirmation is still required.** That is too early. The rebuild must do this instead:

- **Google Ads** (production host only: `protectmybrand.com` and `www.protectmybrand.com`): `gtag('event', 'conversion', { send_to: 'AW-16453829164/OSawCO70iYIdEKyE5qU9', transaction_id: '<submission_id>' })`.
- **ChatGPT Ads** (same hosts only): after `oaiq("init", { pixelId: "Uv7pSuyUxnPS3AhEBAmaQ3" })` on every public page, fire `oaiq('measure', 'lead_created', { type: 'customer_action' }, { event_id: '<submission_id>' })`.
- Fire both **only after the scan is confirmed or actually started** — when a `scan_session_token` and `request_id` are returned, or after the email link has started the scan — not when the API has only queued a confirmation email, and not on a bare view of `/thank-you`.
- Never fire on staging or preview hosts. Never let a tracking error block the scan.

Account tag `AW-16453829164` and the ChatGPT pixel init belong in the shared head snippet on every public page (today the ChatGPT pixel is on Home only; Pricing has the dialog but not that pixel).

### 13.7 How to wire it on the new pages

- **Home hero:** keep the one name field and “Get my free scan.” Submitting goes to `/free-scan` with the name pre-filled, or opens the same form. `/?access=scan` must keep working (redirect to `/free-scan` is fine).
- **`/free-scan`:** the full form, two steps, same payload, same Turnstile, same consent.
- **Build page, presence-scan variant, and `/lp/...` landers (including `/lp/local-business`):** same form and same API. Only the headline and supporting line change (see §4.6). Buttons with `data-scan-trigger` may still open the form.
- **`/thank-you`:** keep the path, noindex, email-delivery copy, and (if you still personalize) the current `sessionStorage` keys: `pmbReportEmail`, `pmbReportFirstName`, `pmbThankYouStartedAt`, plus `pmbScan` / `pmbScanSessionToken` as used today.
- Restyle freely. Do not break the contract in this section.

### 13.8 Test checklist (builder, with a test email)

Run this on **staging** (`pmb-v2-staging.vercel.app` or the current staging host), which must point at the **staging** Railway API. Use a real mailbox you control. Do **not** submit the production form during development.

1. Open Home, submit the hero field, and confirm the name is pre-filled on the full form.
2. Open `/?access=scan` and `/free-scan` and confirm the form opens.
3. Open the Build page and `/lp/local-business` and confirm the presence-scan copy still posts the same payload shape.
4. Try submit without Turnstile and without consent — both must block.
5. Complete a real staging scan to the test email, including any confirmation-link step. Confirm the report arrives from the expected from-address (today the thank-you page names `pmb@protectmybrand.com`) and that the thank-you page does not claim it was sent before it was.
6. Confirm staging does **not** fire Google Ads or ChatGPT lead conversions (Tag Assistant / network). Confirm a production-host check (or a reviewed code path) fires them only after a confirmed or started scan, with `transaction_id` / `event_id` set to `submission_id`.
7. Confirm a failed or unconfirmed intake does not fire those conversions.
8. Confirm CSP did not block Railway, Turnstile, or the tags.
9. After launch, run **one** production scan only with Branden or Cody’s permission.

---

## Appendix A — Writing principles (apply, do not paste as a blog post)

These come from a 19 November 2026 article by Derick Carneiro on writing ads for strangers, adapted for this brand. His personal performance claims were not independently verified and must not appear on the site. Do not copy fear hooks or scarcity tactics from that article or from competitors.

1. A cold visitor is not ready to buy a plan from the first line. Earn the read, explain why past attempts fail and what can work, show why this is the place, then offer a free, reversible next step: the scan.
2. Do not open ads landers with the price or a feature catalog. Do not send cold ad traffic to a price-first `/pricing` page.
3. One page, one audience. Home talks to everyone in four cards. Each `/lp/` page talks to one avatar only.
4. Sell the mechanism (verify, then remove / push down / build), not a list of platforms. GBP, Wikidata, schema, and multilingual work are bullets on Build or Protect.
5. Before claiming a difference, say why this is hard to do alone (same-name matches, policy routes, consistent publishing).
6. The difference is the answer to those conditions: verified matches, the right route, proof with links, and “if nothing to fix, we will say so.” Not “we control Google.”
7. Every extra bullet must raise the odds, make the outcome concrete, cut effort, or make the timeline believable. If it does none of those, cut it.
8. Honest timelines are more believable than fast promises. Scans are aimed at about 20 minutes. Repair and presence work usually take months.
9. The close is the free scan, not a squeeze.
10. A premises document (this brief) is the only source of claims. Do not let a model invent psychology, numbers, or proof.

---

## Appendix B — Facts you may use (and nothing else)

- Legal name: Protect My Brand LLC.
- Public site: https://www.protectmybrand.com
- Public email: pmb@protectmybrand.com
- Location to state: Miami, Florida. No walk-in location. No invented street address.
- Founder: Branden Condy.
- Already published prices on the live site (as of 28 November 2026): Repair is $498/mo; setup by severity is Light $0, Repair from $2,500, Crisis from $10,000 and severe cases up to $30,000; the live pricing page also says no contracts and cancel anytime, and that every plan includes ongoing monitoring, new positive results work, social and profile cleanup, a plan for harmful results, and proof of every move with links. Keep these only if they remain true at checkout. The suggested competitive table in §12 is **not** a published fact until Cody approves it.
- Locked tagline: Protect My Brand: your name, fixed and built in Google and AI search.
- Verified competitor starting prices, last checked 28 November 2026, are listed in §12 (sources: Reputation Pros public pricing section; https://www.reputationx.com/pricing).
- Free scan promise, as quoted above.
- Existing Google Ads tag AW-16453829164 and conversion AW-16453829164/OSawCO70iYIdEKyE5qU9.
- Existing ChatGPT Ads pixel id Uv7pSuyUxnPS3AhEBAmaQ3.
- Current legal pages exist and have the dates noted in §4.10.

If a fact is not on this list and not supplied later by Cody or Branden in writing, do not put it on the site.

---

*End of brief.*
