# ORM Competitive Deep Dive for Protect My Brand (PMB)

**Prepared:** 29 November 2026
**Scope:** 13 named firms, 4 more found in search results, plus adjacent tools (data-broker removal, Google's free tools, review platforms).
**Rules followed:** Public pages only. Nobody was contacted, and no forms, scans or sign-ups were submitted.

---

## 0. Method and limits (read this first)

- **WebFetch could not reach any competitor site.** This session's network only allows `protectmybrand.com` (`reputationx.com` and `www.reputationpros.com` both failed DNS through the session proxy). Every finding below therefore comes from **WebSearch in "extended" mode, limited to each firm's own domain**. That mode reads the search engine's indexed copy of each page and returns excerpts. I did not render the pages live.
- **What that means for accuracy:**
  - **Quoted text** is what the search index returned from the firm's page. It is usually verbatim, but some is lightly paraphrased into third person; those cases are marked *(paraphrase)*. Before quoting a competitor publicly, check the wording in a browser.
  - **Page age:** the search tool said many indexed pages were 100–1,600 days old. Where it gave an age, I note it, because prices may have changed since.
  - **Pricing tables:** on Reputation X the visible-text extraction seems to pair some prices with the tier next to them, while the page's structured data (schema) agrees with the brief. Details are in §1.
- **"Date checked"** means 29 Nov 2026 for every row. It is the date I searched, not the date the page was last updated.
- **To upgrade this to a live-page check:** allow the competitor domains in the session's network settings and re-run WebFetch on the URLs listed here. The first two to check are `reputationpros.com/pricing/` and `reputationx.com/pricing`.

---

## 1. Re-check of the 28 Nov 2026 brief

### Reputation Pros ([pricing](https://reputationpros.com/pricing/), [home](https://reputationpros.com/), [ToS](https://reputationpros.com/terms-of-service/))

| Brief figure | Status on 29 Nov 2026 | Notes |
|---|---|---|
| Essential $3,000/mo | **Holds** | Pricing table and homepage. Includes 2 targeted search terms, 1 personal website and monthly reporting. |
| Growth $5,000/mo | **Holds** | Marked "most popular". Feature lists differ between pages (pricing page: 3 terms + 2 premium placements/mo; homepage: 3 terms, 10 authority articles/mo, bi-monthly press releases). Some pages call the tiers "Advanced" or "Foundation" instead. |
| Elite $7,500/mo | **Holds** | 5 terms, 2 personal sites, a scholarship site, 20 social profiles, 36 backlinks/mo, monthly press release, monthly strategy call. |
| VIP $10,000+/mo | **Holds** | Custom. 7 terms, 50 backlinks/mo, 5 premium placements/mo, Slack/WhatsApp support, rapid crisis response. |
| "No setup fees; cancel anytime" | **Holds as marketing copy, but the ToS qualifies it** | Homepage: "No setup fees · Cancel anytime · Dedicated support". The **Terms of Service require 30 days' written notice to cancel, billing continues through the notice period, and all fees are non-refundable**, including on early cancellation *(paraphrase of ToS)*. |

There is also a separate **Google Knowledge Panel service** ([page](https://reputationpros.com/google-knowledge-panel-service/)): **$1,500/mo for individuals or $2,000/mo for businesses, six payments required** ($9,000 / $12,000 minimum), then $750 / $1,000/mo maintenance. Cancellation needs 30 days' written notice. The page says recognition may take nine months or more and is not guaranteed. A **Reddit & AI Visibility** service ([page](https://reputationpros.com/reddit-ai-visibility/)) lists $3,000 / $5,000 / $7,000 per month. Only the $3,000 tier was clearly visible in the excerpt; the other two prices came from the search summary.

### Reputation X ([pricing](https://www.reputationx.com/pricing), [suppression](https://www.reputationx.com/services/repair/suppress), [ethics](https://www.reputationx.com/about/ethics))

| Brief figure | Status | Notes |
|---|---|---|
| Targeted Suppression from $3,000/mo | **Holds, with a small conflict** | The suppression page and the pricing page's structured data both say $3,000 / $5,000 / $10,000. The visible-text extraction of the pricing page showed "From $5k /mo" next to Targeted and "From $10k /mo" next to Full, which looks like a one-tier offset in extraction. Check in a browser. |
| Full Suppression from $5,000/mo | **Holds, same conflict** | Adds removal where possible, review management, publisher outreach and a dedicated account manager. |
| Enterprise from $10,000/mo | **Holds** (suppression page and structured data) | The visible-text extraction didn't show the price. Adds global search repair, multi-language work, PR coordination and quarterly reviews. A separate corporate page says enterprise ORM costs "$8,000 to $15,000 per month". |
| Reputation SEO Core / Authority / Ongoing = $3,000 / $5,000 / $2,000 | **Holds per structured data** | Structured data: Core minPrice 3000, Authority $5,000. Ongoing SEO is "from $2,000/mo", sold "as an add-on after an SEO package" ("Hold the rankings you have built"). Visible text showed Core $5k and Authority $2k, the same apparent offset. |
| Reputation Marketing from $3,500/mo | **Holds** | "From $3.5k /mo". There is also a Brand Building tier at $7.5k/mo. |
| Strategy audit from $2,500 one-time | **Holds** | Strategy work runs from "$2,500 for a basic audit to $10,000+" for advisory. |
| Custom campaigns from $8,000/mo | **Holds** | "From $8k /mo" for a bundle of 2+ services with a dedicated team. Full Service is $15k/mo. |
| "Do not lock clients into long-term contracts" | **Holds in substance; exact phrase not confirmed** | Pricing FAQ: most campaigns "require 6-12 months to achieve significant results, but [they] don't lock [clients] into long-term contracts" *(the index returned it in third person)*. Ethics page: "month-to-month engagement with no long-term contracts required" *(paraphrase)*. Typical suppression engagement: 6–12 months. |

Other Reputation X figures found: GEO (AI search) Basic from $3k/mo, Standard from $5k/mo, and **Ongoing AI Monitoring from $2k/mo** (requires a GEO package). Wikipedia editing from $3k/mo. Knowledge Panel development from $3k/mo on one page, though the tier extraction there looks offset too (unverified). Overall FAQ range: "$3,000 to $20,000+ per month".

---

## 2. Firm profiles

Legend: **Pos** = headline and positioning · **$** = prices, terms, guarantee · **Funnel** = lead magnet and what the visitor gives up · **Proof** = trust signals shown · **Risk** = notable claims, stated neutrally · **Creators/No-presence** = relevant services · **Src** = sources (all checked 29 Nov 2026).

### 2.1 Reputation Pros
- **Pos:** Full-service ORM for individuals and businesses. Ads landing page titled "Stress-Free Online Reputation Management", with the headline "Push Down Negative Content Online" / "Tell Your Positive Story". Many industry and city pages (watch retailers, vets, hotels, universities, Hong Kong, Dallas and others), plus white-label ORM for agencies.
- **$:** See §1. Tiers $3k–$10k+/mo. No setup fee. "Cancel anytime" in marketing, but 30-day notice and non-refundable fees in the ToS. **Guarantee:** "at Reputation Pros, we don't offer guarantees, but our experts remain committed to delivering real results" (white-label page).
- **Funnel:** "Free 30-Minute Reputation Assessment" / "Get Your Free Reputation Consultation". The form first asks business or personal, then "set up a free call". The crisis-page form **requires first name, last name, email and phone**.
- **Proof:** Trustpilot profile in structured data (about 20 reviews; rating not seen), "award-winning" language, many industry pages. Unverified.
- **Risk:** Deliverables like "36 monthly backlinks", "premium placements" and a "scholarship site" are link-building tactics that Google's spam policies (link schemes, [site reputation abuse](https://developers.google.com/search/docs/essentials/spam-policies)) look at closely. This is stated neutrally; the page doesn't say how placements are bought. "Cancel anytime" vs the ToS notice period is a gap between copy and contract.
- **Creators/No-presence:** A celebrity page covers "Actor, Musician, Athlete, Models, Influencer" ([page](https://reputationpros.com/orm-services/individuals/celebrities/)). The Knowledge Panel service ($9k–$12k minimum) is their Build-type offer. Reddit & AI visibility is a separate retainer.
- **Src:** [pricing](https://reputationpros.com/pricing/), [home](https://reputationpros.com/), [ToS](https://reputationpros.com/terms-of-service/), [knowledge panel](https://reputationpros.com/google-knowledge-panel-service/), [Reddit & AI](https://reputationpros.com/reddit-ai-visibility/), [ads LP](https://reputationpros.com/google-ads-2/), [white-label](https://reputationpros.com/white-label-online-reputation-management/), [crisis](https://reputationpros.com/online-reputation-crisis-management/).

### 2.2 Reputation X
- **Pos:** "Reputation Management & Wikipedia Services". In business "since 2005". Serves executives, brands and public figures: repair (remove, correct, suppress, separate), improve (SEO, reviews, GEO/AI) and Wikipedia.
- **$:** The most detailed public rate card in the set (§1). Monthly retainers, typical project about 6 months, "scoped after a free assessment". **Guarantee:** no outcome guarantee found. The contract stance is "no long-term contracts" (§1).
- **Funnel:** Several free tools. **RepuScore** (a 0–100 score of search results, reviews and sentiment) has an email field: "sent by email, usually within the hour", "no sign-up required", "100% free". There is also a competitor comparison tool, a Wikipedia notability checker, and a **free AI search audit** on the GEO page. The free-assessment forms ask for name, email and "often a mobile number" ("results in 24 hours"). Phone 1-800-889-4812.
- **Proof:** Badges from Google, BBB, Trustpilot, Glassdoor and Clutch on the homepage (ratings not independently checked). The founding year. A lot of educational content.
- **Risk:** Prices differ between pages (structured data vs visible text; Wikipedia "Basic Edit from $3,000/mo" vs "$5k" elsewhere). The legal entity appears as both "Obtainium Ventures LLC" and "Obtainium LLC". Not a claim risk, just inconsistency.
- **Creators/No-presence:** A personal-branding service ("Turn Your Reputation Into a Growth Engine"), knowledge panel work, and content on why being absent online hurts ("57% of employers won't interview candidates they can't find online", their stat). The influencer content is aimed at brands, not creators.
- **Src:** [pricing](https://www.reputationx.com/pricing), [suppress](https://www.reputationx.com/services/repair/suppress), [GEO](https://www.reputationx.com/services/improve/geo-ai-reputation), [contact](https://www.reputationx.com/contact), [RepuScore](https://www.reputationx.com/tools/repuscore), [ethics](https://www.reputationx.com/about/ethics), [business](https://www.reputationx.com/solutions/business), [personal branding](https://reputationx.com/services/personal-branding).

### 2.3 NetReputation
- **Pos:** "Rated #1 Online Reputation Management Company" (attributed to Newsweek and NeilPatel.com, 2025 and 2026). Full-service ORM for businesses and individuals, founded 2014, offices in Sarasota FL and Kansas City. "10,000+ reputations repaired".
- **$:** No rate card. "Tailored quote after an initial analysis" *(paraphrase)*. Their cost guide says engagements start around $3,000/mo, gives an industry range of $500–$50,000/mo, and warns that setup and audit fees may be billed separately. **Guarantee:** "100% satisfaction guarantee", which covers "your satisfaction with our work and service", and "we do not guarantee a specific ranking or that a specific item will be removed."
- **Funnel:** A free, no-obligation analysis with a reputation specialist, phone 800-200-3000, and a promised **callback within one business hour**. Also a free reputation score scan or app and a monitoring scan.
- **Proof:** "#1" ranking badges, a claimed 4.7/5 rating, and a reviews page. Unverified.
- **Risk:** The "#1 by Newsweek" claim couldn't be verified, and InternetReputation.com makes the same claim (§2.8). Such rankings often come from sponsored listicles. Unverified either way.
- **Creators/No-presence:** VIP and celebrity reputation management for public figures and influencers. Social monitoring (TikTok, Instagram, YouTube), fake-profile removal, influencer PR placements. A **Google Business Profile management** service covering setup, verification, categories, photos, posts and review replies (no published price).
- **Src:** [home](https://www.netreputation.com/), [repair](https://www.netreputation.com/online-reputation-repair/), [removal](https://www.netreputation.com/content-removal/), [cost guide](https://www.netreputation.com/how-much-does-reputation-management-cost/), [GBP](https://www.netreputation.com/google-my-business/), [VIP](https://www.netreputation.com/vip-reputation-management/), [process](https://www.netreputation.com/process/).

### 2.4 ReputationDefender (by Norton / Gen Digital)
- **Pos:** "ReputationDefender by Norton". Helps "individuals, professionals, executives, families, and businesses take control of what appears online". There are VIP services for executives and public figures, plus privacy and concierge digital security. Gen Digital (Norton, LifeLock) is the parent per [Wikipedia](https://en.wikipedia.org/wiki/Gen_Digital) and third-party sources; this wasn't confirmed on the RD site itself.
- **$:** **The ORM price is not published** (a third party reports a 404 at /pricing). The privacy sign-up page lists **Free $0, Privacy Pro $9.95/mo, $99/yr or $179/2 yrs** (page age unknown). Third-party vendor blogs estimate ORM at about $1,000–$25,000/yr with annual commitments. **Unverified**, since those blogs compete with RD. **Guarantee:** none found.
- **Funnel:** A **free Reputation Report Card**: you enter a name, city and profession, it runs an automated search, and "proprietary AI" grades the results. You can label each result good, bad or indifferent. There are also free confidential consultations, and an expert follows up within 24 hours of a form submission. Whether the report needs an email or phone is unverified.
- **Proof:** Norton brand association, a success-stories page, and "since 2006".
- **Risk:** Nothing flagged. A Wikipedia note on the Reputation.com/RD history cites a critic saying it charged for removals with "no guarantee of success". That is historical.
- **Creators/No-presence:** No creator-specific offer found. Executive and VIP privacy offers.
- **Src:** [home](https://www.reputationdefender.com/), [report card](https://www.reputationdefender.com/report-card), [report terms](https://www.reputationdefender.com/legal/reputation-report-terms), [privacy](https://www.reputationdefender.com/privacy), [sign-up](https://me.reputationdefender.com/registration/withFree/true), [who we serve](https://www.reputationdefender.com/who-we-serve).

### 2.5 BrandYourself
- **Pos:** "Reputation Management & Online Privacy". DIY software plus managed services, and VIP or executive branding.
- **$:** FAQ: free account, or **Premium $99/yr**. **Concierge managed services "typically start around $599 per month"**. The VIP page says "plans start at $2,000/month". **These pages may be several years old (the tool reported roughly 674 to 4,500+ days), so treat the numbers as possibly stale.** **Guarantee:** none found.
- **Funnel:** A **free scan that "takes 60 seconds", "No credit card required"**. It returns a risk scan, a **Reputation Score** ("like a credit score for your digital footprint") and a report. The free tier lets you optimize 3 properties. Requires creating an account.
- **Proof:** Not captured in the index excerpts (unverified).
- **Risk:** Nothing flagged.
- **Creators/No-presence:** Personal-branding DIY for people with a thin presence ("How To Start Branding Yourself Online"). Data-broker removal from "over 25 data brokers".
- **Src:** [home](https://brandyourself.com/), [FAQ](https://brandyourself.com/university/guide/faq), [VIP](https://brandyourself.com/vip), [guardian](https://guardian.brandyourself.com/).

### 2.6 Status Labs
- **Pos:** "Premier full-spectrum reputation management agency" for companies, executives and public figures. It manages how clients look "in search, news, social, and AI tools". Offices in **Austin, New York, Miami, London, Los Angeles and Hamburg**, so it is a **direct Miami competitor**. Founded 2012, part of Millbrook Companies.
- **$:** "Does not publish price tiers because the work we do does not come in tiers." Range: "approximately $1,500 per month for focused efforts" to "$25,000 or more per month" for complex cases with press, legal and AI work. **Guarantee:** this is inconsistent across the site.
  - Older Ads landing page: "**Status Labs is the only online reputation management firm that guarantees its work**", and it "won't stop until your negative search results are off of page one" *(index excerpts from [orm.statuslabs.com](https://orm.statuslabs.com/online-reputation-management-lp/) and [/ORM/](https://www.statuslabs.com/ORM/))*.
  - Current ORM page (about 472 days old): it cannot guarantee specific outcomes "due to the dynamic nature of digital information environments" and instead commits to working until agreed objectives are reached *(paraphrase)*.
  - 2026 blog posts argue that a specific guarantee "signals either a trivial target or a risky tactic".
- **Funnel:** "Confidential consultations — no commitment required." No self-serve tool found.
- **Proof:** Press logos and mentions ("profiled in The New York Times, Forbes"), Inc. 5000, "Fortune 500 companies, CEOs, and celebrities", whitepapers, and a monthly "AI Search Brief".
- **Risk:** The old "only firm that guarantees" claim is still indexed and conflicts with its current position. The "up to 40% AI visibility gains" claim is unverified.
- **Creators/No-presence:** No creator-specific page. **AI Reputation Guard and GEO** include an AI Visibility Audit across ChatGPT, Gemini, Claude and Google AI Overviews, and **proprietary monitoring of how those engines describe clients**. This is the most developed AI-answer offer in the set.
- **Src:** [home](https://statuslabs.com/), [pricing blog](https://statuslabs.com/blog/understanding-status-labs-pricing), [recovery](https://statuslabs.com/blog/reputation-recovery), [ORM](https://statuslabs.com/services/online-reputation-management), [AI RM](https://statuslabs.com/services/ai-reputation-management), [GEO](https://statuslabs.com/services/generative-engine-optimization).

### 2.7 Erase.com
- **Pos:** Headline "**The internet doesn't forget. We fix that.**" Removal and suppression for businesses and individuals, "100,000+ clients since 2009", on Google, Trustpilot, Glassdoor, Indeed and "20+ other platforms". Many per-platform removal pages (mugshots, gripe sites, Tripadvisor, FinanceScam and others).
- **$:** Pay on results: "charges apply only after content has been confirmed removed" *(paraphrase)*. Prices conflict: the 2026 cost guide says Erase **does not publish pricing** and that third-party figures are inaccurate, while another Erase page lists "single link removal at $2,500–$5,000" and one guide says "$3,000+". **Guarantee:** the FAQ describes a **lifetime guarantee**: if a removed item resurfaces it is removed again at no extra cost, "or a full refund for that item". The content-removal page limits this to the same URL. The FAQ also says no ethical company can guarantee a removal because platforms decide *(paraphrase)*.
- **Funnel:** "Get a Free Quote" plus phone 866-923-7273. A free, no-obligation assessment of current results and risks. Form fields unverified.
- **Proof:** BBB A+, "as seen in" Forbes, CNN, Inc. and Fast Company, a case-studies page, and **self-published "best of 2026" lists that rank Erase first**.
- **Risk:** Self-ranking listicles presented as comparisons. Contradictory statements about whether prices are published.
- **Creators/No-presence:** No creator-specific page found.
- **Src:** [home](https://www.erase.com/), [FAQ](https://www.erase.com/faqs/), [content removal](https://www.erase.com/content-removal/), [cost guide](https://www.erase.com/how-much-online-content-removal-costs/), [review removal](https://www.erase.com/review-removal/), [case studies](https://www.erase.com/case-studies/), [self-ranking list](https://www.erase.com/best-online-reputation-management-companies/).

### 2.8 InternetReputation.com
- **Pos:** Business ORM (reviews, SEO, packages) and individual privacy and removal. Says Ebiznewswire, Digital Exits and Newsweek rated it "#1 in the reputation management sector".
- **$:** No published prices ("costs vary based on your specific needs"). **Guarantee:** "satisfaction guarantee" for campaigns, and pages cite a **money-back guarantee** for content removal and suppression. Terms not published.
- **Funnel:** Free reputation-score scan or free analysis **by phone** (941-259-4554; one page shows 941-628-7873). This is the most phone-dependent funnel in the set.
- **Proof:** "#1" claims and a single on-site testimonial. Third-party ratings not found.
- **Risk:** An unverified "#1 by Newsweek" claim, also made by NetReputation. A money-back guarantee without published terms.
- **Creators/No-presence:** Not found. A Glassdoor employer-reputation page exists.
- **Src:** [content removal](https://www.internetreputation.com/content-removal/), [reputation score](https://www.internetreputation.com/reputation-score/), [business services](https://www.internetreputation.com/internet-reputation-top-online-business-reputation-services-provider/), [free tools](https://www.internetreputation.com/free-online-reputation-management-tools/).

### 2.9 Reputation911
- **Pos:** "Personal Reputation Management: Online and AI Searches". Removal, suppression, reviews and crisis for individuals and businesses, operating since 2010. Many DIY opt-out guides (NumLookup and others) and niche pages such as "Leaked Snapchat Removal".
- **$:** "**Our services start at $500**", with one-time and monthly options. Tiers are "Remove & Restore", "Suppress & Promote" and "Crisis Management", and some are "call for a custom quote". The cost guide gives industry ranges: ongoing $500–$10,000+/mo and permanent removal "$500 – $15,000+ per link". **Guarantee:** "no reputable content removal company can guarantee removal from the source in every case". Instead it offers a "guarantee of action": "we will take immediate action to clean up your search results through direct removal or suppression."
- **Funnel:** "Completely free, confidential consultation where we'll walk through your results together", which is a call.
- **Proof:** Not captured (unverified).
- **Risk:** Nothing flagged; the guarantee wording is carefully scoped. **This is a good model for honest guarantee language.**
- **Creators/No-presence:** Personal plans include optimizing "across AI-driven platforms". There is leaked-content removal (Snapchat) but no named creator program.
- **Src:** [personal pricing](https://reputation911.com/personal-reputation-management/#pricing), [content removal](https://reputation911.com/content-removal-services/), [cost guide](https://reputation911.com/reputation-management-cost/), [business](https://reputation911.com/business-reputation/), [leaked Snapchat](https://reputation911.com/remove-leaked-snapchats/).

### 2.10 WebiMax
- **Pos:** A digital marketing agency with ORM, review management, monitoring and content removal. Its main hook is the stat "92% of users don't go past page 1".
- **$:** Quote-based ("Transparent pricing. No obligation required."). Terms conflict: the review-management page says that service is **not** month-to-month, while the review-generation page says "All our clients are on a per month basis". **Guarantee:** none. The content-removal page claims a "**92% success rate**" and removal "in 30-90 days", without defining success.
- **Funnel:** "Start With a Free Reputation Analysis" or a price quote, worked under NDA.
- **Proof:** "Voted 2021's best reputation management service by Business.com, NewsWeek, International Business Times, Clutch" and "#1 by TopTenReviews.com". Client counts conflict ("5,000+ businesses" vs "10,000+ reputations"). A "5.0 client feedback" badge.
- **Risk:** An undefined success rate. Dated awards (2021). **Lorem-ipsum placeholder text left in an FAQ** on at least one page.
- **Creators/No-presence:** Not found.
- **Src:** [ORM](https://www.webimax.com/digital-marketing-services/reputation-management), [removal](https://www.webimax.com/digital-marketing-services/content-removal/), [reviews](https://www.webimax.com/digital-marketing-services/review-management/), [LP](https://lp.webimax.com/reputation-management2), [home-v1](https://www.webimax.com/home-v1).

### 2.11 Igniyte (UK)
- **Pos:** UK-based ORM and content-removal firm mostly for businesses and executives (case studies include a global nuclear-fuel company), with UK and US sites. It also publishes annual "Reputation Report" research.
- **$:** **Publishes fee ranges.** UK: "£1,620 +VAT per month for individuals and £1,735 +VAT per month for businesses". US: "between $1,965 and $25,800 per month, (plus a one-off set up cost)". Per-request removal (defamation, policy breach, Right to Be Forgotten) "from £450 +VAT per request". It also notes RTBF can be filed directly with Google for free. **Contract:** "most of our clients sign a contract for a specific period, typically an initial 6-12 months", paid one month in advance. **Guarantee:** "It would be wrong of us to offer guarantees as there are factors outside our control" (FAQ, about 886 days old). It commits instead to monthly KPIs.
- **Funnel:** A **free Reputation Report "in minutes"** (one page says about 5 minutes), "no obligation, confidential, and reviewed by a real specialist", with "only a limited number" prepared each week. It covers what clients and investors see, top risks and next steps. There is also a free consultation and a paid dashboard ("Insiyte").
- **Proof:** Research reports and case studies. Awards and reviews not found.
- **Risk:** The scarcity line ("limited number prepared each week") is a soft pressure tactic. Separate setup fees on the US site.
- **Creators/No-presence:** Not found.
- **Src:** [fees US](https://www.igniyte.com/fees/), [fees UK](https://www.igniyte.co.uk/fees/), [FAQ](https://www.igniyte.com/reputation-management-faqs/), [Google removals](https://www.igniyte.com/google-removals/), [free report](https://www.igniyte.com/reputation-report/).

### 2.12 Minc Law (removal law firm)
- **Pos:** "Dedicated to Fighting Online Defamation & Harassment" and "The Internet's #1 Defamation Law Firm". Lawyers handling defamation, harassment, review removal, privacy and de-indexing.
- **$:** Some flat fees are published, but they differ between pages. **"Guaranteed removal"** from a set list of sites is a flat fee: "$1,500 minimum", "most cases around $2,500+", and the FAQ says "$1,500 to $3,000 per piece". Removal without a lawsuit is "$4,500–$6,000" on one page and "$5,000 – $10,000" on another. Litigation has an "$8,500 retainer", and the average defamation lawsuit is estimated at "$15,000 and $25,000". **Guarantee:** "can guarantee the removal of content for many online gossip and shaming websites" (TheDirty, ShesAHomewrecker, PredatorAlerts, plus consumer-complaint and scam-report sites). Elsewhere: "content removal is not always guaranteed" and, for social takedowns, it "cannot guarantee" results.
- **Funnel:** A "**Free Case Evaluation**": "Get a free review of your situation and walk away with the best path forward". It is an attorney consultation, followed by an engagement letter.
- **Proof:** BBB A+ ("zero complaints"), "4.8+ stars across 110+ Google reviews" (structured data says 4.7 from 754), testimonials, and removal totals that conflict across pages ("25,000+" / "50,000+" / "200,000+" pieces). A self-published "Is Minc Law Legit?" page.
- **Risk:** A page titled "Guaranteed Content Removals". "Nearly 100% online defamation removal rate – all for a flat, reasonable fee". Inconsistent statistics.
- **Creators/No-presence:** Not creator-specific, though it covers harassment, impersonation and privacy, which creators often need.
- **Src:** [home](https://www.minclaw.com/), [guaranteed listing](https://minclaw.com/guaranteed-content-removals-listing), [complaint removal](https://www.minclaw.com/our-services/consumer-complaint-removal-services/), [FAQ](https://www.minclaw.com/defamation-faqs/), [how it works](https://www.minclaw.com/how-it-works/), [legit?](https://www.minclaw.com/is-minc-law-legit-an-in-depth-look/).

### 2.13 Removify (Australia and US)
- **Pos:** "When your reputation is on the line, you can rely on Removify". A platform for removing negative reviews and getting new 5-star reviews ("AMPLIFY"), tracking more than 50 review platforms. Mostly SMBs, plus some professionals (for example, a New York surgeon).
- **$:** No price list. "Quotes are free and usually provided the same day". Pay on success: "you only pay if we successfully remove the review". Note the "**small deposit before we begin which is fully refundable if we are unsuccessful**". Google result removal takes 3–4 weeks, up to 60 days.
- **Funnel:** Submit the review or URL for a free same-day quote.
- **Proof:** 5.0 (US) and 4.9 (AU) from "300+ Google My Business reviews", business-owner testimonials, "award-winning technology".
- **Risk:** "Only pay on success" alongside a required deposit. Many pages are 1,000–1,600 days old.
- **Creators/No-presence:** Not found.
- **Src:** [home](https://removify.com/), [Google reviews](https://removify.com/content-removal/google-reviews/), [FAQ](https://removify.com/faq/), [image removal](https://removify.com/google-image-removal/), [reviews](https://removify.com/reviews/).

### 2.14 Other firms found in search results

**Discoverability (discoverability.co)** appears for "reputation management for influencers". **It is the closest model to PMB's transparency and productized approach.**
- **Pos:** Pages by audience (creators, professionals, people). **Publishes prices.**
- **$:** Search or Reddit monitoring **$99/mo**, All Social $299/mo. Creators page: content amplification $99 for 7 days or $199 for 30 days, single-URL removal $499. **Personal Reputation Management $2,488 one-time** ("not a monthly retainer") covers an assessment of the first two pages, a personal website, profiles, removal work and indefinite search monitoring. **Guarantee:** "$499 per URL … with a defined 60-day performance guarantee". The target is removal, or else de-indexing or suppression "to page four or deeper" for the agreed keyword, with a refund if that isn't reached in 60 days. The site says outright that the $2,488 package is **not** guaranteed: "Removal and search visibility are different outcomes."
- **Funnel:** Self-serve. Send the URL, keyword and context. If they can't take the case, they refund. No free assessment found. Publishes an `llms-full.txt`, so it is optimizing for AI answers.
- **AI:** "SEO and AI Optimization" is quoted per case. No dedicated AI-answer monitoring found.
- **Src:** [creators](https://discoverability.co/for/creators/), [monitoring](https://discoverability.co/services/monitoring/), [personal ORM](https://discoverability.co/services/personal-orm/), [content removal](https://discoverability.co/services/content-removal/), [pricing](https://discoverability.co/pricing/).

**Reputation Rhino (reputationrhino.com)** appears for "remove negative google results".
- Removal and suppression for individuals and businesses. Claims clients including "Hollywood celebrities, members of Congress and C-suite-level business executives". No service prices found. A $4.95 "Google Yourself" guide is used as a tripwire lead magnet.
- **Guarantee:** "Reputation Rhino offers an **unconditional money-back guarantee** on our online reputation management services", and the guarantee page describes a 30-day window with a full refund. The ComplaintsBoard page advertises a "**100% money-back guaranteed removal service**". Its own guide says "no ethical Reputation Repair Company can promise guaranteed removals or guaranteed rankings."
- **Src:** [guarantee](https://www.reputationrhino.com/our-guarantee/), [remove results](https://www.reputationrhino.com/our-solutions/remove-search-results/), [solutions](https://www.reputationrhino.com/our-solutions/), [Google Yourself LP](https://go.reputationrhino.com/google-yourself-v1).

**Guaranteed Removals (guaranteedremovals.com)** appears for "remove negative google results".
- Removal of URLs, reviews, mugshots, videos, data brokers ("300+") and social posts. **No upfront fees, deposits or retainers.** Fixed written quote per URL. "**You only pay when removal is complete, and we guarantee it stays gone.**" "If the content ever reappears, we remove it again at no cost. If that fails, you receive a full refund for that removal", limited to the same URL.
- **Risk:** The brand name itself is a guarantee claim.
- **Src:** [home](https://guaranteedremovals.com/), [FAQ](https://guaranteedremovals.com/frequently-asked-questions/), [Google results](https://guaranteedremovals.com/remove-google-search-results/).

**Media Removal (mediaremoval.com)** appears for "reputation management for influencers".
- "Trusted by 7–9 figure leaders, coaches, influencers, and brands". "**No retainer, no setup fee, no charge if we cannot remove it**". Billed "only when the URL is verified offline". Pricing page: **€500–1,500 per takedown** and **€3,000/mo × 6 months** for ongoing ORM. One page advertises a "30-day money-back guarantee", while the ORM page says "we do not promise permanent removal". It also publishes self-ranked "Top 5 for influencers" lists.
- **Src:** [home](https://mediaremoval.com/), [pricing](https://mediaremoval.com/pricing/), [guaranteed](https://mediaremoval.com/guaranteed-content-removal-services/), [influencer list](https://mediaremoval.com/top-5-reputation-management-companies-for-influencers-in-2025/).

**Benchmarks for the Build path** (from "google business profile setup service" and knowledge-panel searches):
- **googlemybusinessservice.com:** GBP setup **$249**, optimization $199, both for $399. Full refund if setup isn't completed within 14 days ([page](https://googlemybusinessservice.com/google-my-business-setup-service/)).
- **Market ranges** from agency blogs (low reliability): GBP setup **$99–$500 one-time** ($300–$1,500 with local SEO). Management **$125–$500/mo per location**, up to $1,500 ([Merchynt](https://www.merchynt.com/post/google-my-business-management-pricing), [SlashPost](https://slashpost.ai/blogs/google-business-profile/google-business-profile-optimization-cost)).
- **Knowledge panels:** Fiverr gigs from $5. One-time packages around **$499–$900**. **Kalicube from $12,000** fixed price ([Kalicube FAQ](https://kalicube.com/faq/kalicube/kalicube-personal-branding/personal-knowledge-panel-service/how-much-does-a-knowledge-panel-with-kalicube-cost-and-is-it-worth-it-for-my-business/)). Reputation Pros charges $9k–$12k minimum.
- **5WPR** (a PR firm) advertises ORM "**$15K to $75K Retainers**" ([page](https://www.5wpr.com/services/reputationmanagementprfirm.cfm)), which sets the crisis and PR ceiling.

---

## 3. Adjacent tools buyers compare against

| Tool | What it does | Price (vendor pages unless noted) | Funnel | Relevance to PMB |
|---|---|---|---|---|
| **DeleteMe** | Data-broker removal, human-assisted | Solo **$129/yr**; 2 people $229/yr; family of 4 $329/yr; business custom. Auto-renews. | **Free scan**: name + location, checks "a limited number of sites" | Sets the price buyers expect for privacy cleanup (about $10/mo). PMB shouldn't charge ORM rates for data-broker opt-outs. [help](https://help.joindeleteme.com/hc/en-us/articles/26605377008531-How-much-does-a-DeleteMe-Subscription-cost), [scan](https://joindeleteme.com/scan/) |
| **Incogni** | Automated removal from 420+ brokers | Standard about **$7.99/mo annual** ($15.98 monthly); Unlimited $14.99/mo; Family $15.99; Family Unlimited $22.99 (annual totals $95.88–$275.88). **30-day money-back.** Black Friday "58% off" banner seen. | Sign-up; Exposure Scanner on Unlimited | Cheapest automated benchmark. [pricing](https://incogni.com/pricing) |
| **Optery** | Data-broker removal with screenshot proof | **Free Basic** exposure report with screenshots (no card); Core **$39/yr**; Extended $149/yr; Ultimate $249/yr | **Free scan and report with screenshots, then upsell** | **The closest funnel analog to PMB's scan, and it proves "show the evidence first" converts in privacy.** [pricing](https://www.optery.com/pricing/) |
| **Google "Results about you"** | Free. Monitors and requests removal of results showing your phone, address or email, and since Feb 2026 **government IDs** (passport, driver's license, SSN) in the US | **Free** | Google app or goo.gle/resultsaboutyou. Alerts on new matches. | **Buyers can find this themselves.** It won't remove news, government or education pages. PMB should point to it, not resell it. [blog Feb 2026](https://blog.google/products-and-platforms/products/search/results-about-you-government-id-numbers/), [help](https://support.google.com/websearch/answer/12719076?hl=en) |
| **Birdeye** | Review generation and management, listings, messaging | No public price. Third-party estimates **$299 / $349 / $449 per location/mo**, annual. Onboarding about $500–$1,500/location. About 8% renewal fee reported. **Unverified.** | Demo | For SMBs the "Protect" comparison is review software. PMB's business Protect tier should match or sit below about $300/mo or bundle advice. [costbench](https://costbench.com/software/review-management/birdeye/), [contractortoolstack](https://contractortoolstack.com/software/birdeye/pricing/) |
| **Podium** | Reviews, messaging, payments | Core **$399/mo**, Pro **$599/mo** (12-month term per third parties), Signature custom. Fees for 10DLC, seats and overages. **Third-party sources.** | Demo | Same as Birdeye. [skillmammoth](https://skillmammoth.com/blog/podium-pricing), [eesel](https://www.eesel.ai/blog/podium-pricing) |

---

## 4. Synthesis

### 4.1 What every competitor offers (table stakes)
1. **Free consultation or assessment.** 16 of the 17 firms offer one (Discoverability is self-serve). Most need a **call**, often with a phone number collected (Reputation Pros crisis form, Reputation X "often a mobile number", NetReputation callback in an hour, InternetReputation phone-first).
2. **Removal plus suppression as two tracks.** Everyone frames it as "remove where possible, push down the rest" (Reputation Pros, Reputation X "Remove, Correct, Suppress, or Separate", Reputation911, Erase, NetReputation). **PMB's Repair framing is standard, not a differentiator.**
3. **Monthly retainers with a 6–12 month expectation** (Reputation X, Igniyte, Media Removal 6 months, Reputation Pros Knowledge Panel 6 payments).
4. **Personal and business split, plus a VIP/executive/celebrity page** (nearly all).
5. **Review management** for businesses (Reputation X, NetReputation, WebiMax, Removify, Erase).
6. **Monitoring and alerts** (NetReputation, Reputation911, Discoverability, Status Labs).
7. **AI search is becoming standard at the top end in 2026:** Status Labs (AI Reputation Guard and LLM monitoring), Reputation X (GEO from $3k/mo, AI monitoring from $2k/mo, free AI search audit), Reputation Pros (Reddit & AI from $3k/mo), Reputation911 ("Online and AI Searches"). **"We check AI answers" no longer stands out by itself. Including it at a low price or for free does.**
8. **Trust badges:** BBB, Trustpilot, Google rating, "as seen in" press logos, and "#1 rated" claims.

### 4.2 Gaps PMB can own
1. **A scan that shows evidence, with no call.** Most scans return a **score** (BrandYourself's Reputation Score, Reputation X's 0–100 RepuScore, ReputationDefender's grade) or a teaser that leads to a call (Igniyte's report is "reviewed by a real specialist"). **None found shows, per URL, which policy route removal would use and which items must instead be pushed down.** PMB's emailed report (about 20 minutes, no call) could list each result with a label (*likely removable under policy X / suppress only / positive / missing*), an AI-answer snapshot, and a presence gap list. Speed alone isn't unique (BrandYourself says 60 seconds; Reputation X "usually within the hour"; Igniyte "in minutes"). **The per-result evidence and the absence of a phone field are the difference.** Optery shows that screenshot-backed free reports convert in the nearby privacy market.
2. **Honest triage, including "do this one yourself for free".** Only Igniyte (RTBF "it's free") and some Discoverability guides point buyers to free routes. PMB can name Google's **Results about you** (now including government IDs), outdated-content removal and publisher corrections desks in the report. That builds trust and filters out buyers who can't be helped.
3. **A fixed-price Build / "Google Fix" path for people and businesses with no presence.** The market splits into **cheap generic GBP setup** ($99–$500) and **expensive knowledge-panel retainers** (Reputation Pros $9k–$12k, Reputation X from $3k/mo, Kalicube from $12k). Almost no reputable ORM firm sells a **one-time "you show up correctly on Google" package** combining GBP, branded-search pages, profiles, schema and knowledge-graph signals, and press. Discoverability's $2,488 personal package is the nearest, and it leans toward repair. NetReputation has GBP management but no published price. **This is the clearest gap.**
4. **AI-answer checks included in Protect at a consumer price.** Competitors sell AI work at **$2k–$7k/mo** (Reputation X AI monitoring $2k/mo; Reputation Pros Reddit & AI $3k–$7k/mo; Status Labs bespoke). Discoverability's $99/mo monitoring has no AI-answer product. **A Protect tier around $99–$199/mo with search, AI-answer (ChatGPT, Gemini, Google AI Overviews, Perplexity) and Reddit checks would have little direct competition.**
5. **Creators.** Influencer pages exist (Reputation Pros celebrity page, NetReputation VIP, Discoverability creators, Media Removal), but none of the majors has a dedicated creator **product**. Creator problems (leaks, impersonation and fake accounts, Reddit and forum threads, doxxing, brand-deal due diligence) are covered piecemeal. **A further hypothesis, not verified:** many creators have large social followings but weak Google and knowledge-graph presence, so PMB's Build path ("make Google and AI answers recognize you") fits creators as well as no-presence businesses.
6. **Terms that match the marketing.** Several firms' copy and contracts disagree: Reputation Pros "cancel anytime" vs 30-day notice and non-refundable fees; Status Labs' old "only firm that guarantees" vs its current disclaimer; Removify's "pay on success" with a deposit; WebiMax month-to-month vs not. **PMB can put a plain-English terms summary on the pricing page that matches its ToS word for word.**
7. **Local Miami presence.** Status Labs lists a Miami office. NetReputation and InternetReputation are in the Sarasota area. Bilingual (English/Spanish) service and South Florida industries (hospitality, real estate, medical, legal, nightlife) weren't seen as specialties in the excerpts. **This is unverified; check whether PMB wants to lead with it.**

### 4.3 Pricing bands by service type (as of 29 Nov 2026)

| Service | Low end | Common band | High end | Sources |
|---|---|---|---|---|
| **Suppression / repair retainer** | $500/mo (Reputation911 "from"), about $599/mo (BrandYourself concierge, possibly stale), $1,500/mo (Status Labs focused) | **$3,000–$5,000/mo**, 6–12 months (Reputation Pros, Reputation X, NetReputation, Media Removal €3k×6); Igniyte about $1,965/£1,620/mo | $10k–$25k+/mo (Reputation Pros VIP, Reputation X Enterprise, Status Labs, Igniyte $25.8k) | §1, §2 |
| **Per-URL removal (policy, outreach, pay on success)** | **$499** (Discoverability), €500 (Media Removal), £450+VAT (Igniyte) | $1,500–$3,000 per piece (Minc guaranteed list), $2,500–$5,000/link (Erase, disputed) | "$15,000+ per link" (Reputation911 industry range) | §2 |
| **Legal removal** | $4,500–$10,000 without a lawsuit (Minc) | $8,500 litigation retainer | $15k–$25k average lawsuit | Minc |
| **Monitoring (Protect)** | Free (Google Results about you) | **$99/mo** search or Reddit (Discoverability), $299/mo all social | $2,000/mo AI monitoring (Reputation X) | §2, §3 |
| **AI / GEO** | $2k/mo monitoring add-on | $3k–$5k/mo (Reputation X GEO); $3k/$5k/$7k (Reputation Pros Reddit & AI) | Bespoke (Status Labs) | §2 |
| **Build: knowledge panel / personal brand** | $5 gigs; $499 one-time | $900 one-time; $1,500–$2,000/mo × 6 (Reputation Pros) | $3k+/mo (Reputation X); $12,000 (Kalicube) | §2.14 |
| **Build: GBP setup** | $99–$249 | $300–$500 one-time | $1,500 with local SEO | §2.14 |
| **GBP / local management** | $125/mo/location | $150–$500/mo | $1,500/mo | §2.14 |
| **One-time personal package** | n/a | **$2,488** (Discoverability) | n/a | §2.14 |
| **Data-broker removal** | $39/yr (Optery Core) | $96–$129/yr (Incogni, DeleteMe) | $249–$499/yr (Optery Ultimate, family plans) | §3 |
| **Review software (SMB)** | n/a | $299–$599/mo per location (Birdeye, Podium; third-party estimates) | Custom enterprise | §3 |
| **Crisis / PR** | n/a | $5k–$25k+/mo (Status Labs) | $15k–$75k retainers (5WPR) | §2 |
| **Strategy audit** | n/a | **$2,500 one-time** (Reputation X) | $10k+ advisory | §1 |

Setup fees: Reputation Pros advertises none. Igniyte US charges "a one-off set up cost". NetReputation's guide warns setup and audit fees may be separate. Birdeye onboarding reportedly costs $500–$1,500 per location.

### 4.4 Funnel patterns that convert (as observed; no conversion data was available)
1. **Free consult with a phone call.** This is the default for high-ticket retainers (Reputation Pros 30-minute assessment, Status Labs, Minc "Free Case Evaluation", Reputation911, WebiMax, Erase "Free Quote"). It suits $3k+/mo sales but adds friction for anxious or private buyers.
2. **Automated score, then sales follow-up.** BrandYourself (60-second scan, account), Reputation X RepuScore (email, report within the hour), ReputationDefender Report Card (name, city, profession), Igniyte (report in about 5 minutes), NetReputation score app. A score is easy to share but **opaque**.
3. **Free evidence report, then low-priced subscription.** Privacy tools (Optery screenshots, DeleteMe scan). Converts at low prices.
4. **Pay on success with a per-URL quote.** Removify (same-day quote, refundable deposit), Erase, Guaranteed Removals, Media Removal. Lowers perceived risk. The weak spot is how "success" and resurfacing are defined.
5. **Published, productized checkout.** Discoverability ($99, $499, $2,488) and googlemybusinessservice.com ($249). Low friction and transparent.
6. **Urgency and scarcity devices.** Igniyte's "only a limited number" of reports per week. NetReputation's one-hour callback. Black Friday discounts on privacy tools.

**Implication for PMB:** the no-call emailed scan combines patterns 2 and 3. To convert it, the report should end in **published, fixed-scope next steps** (pattern 5), with **pay-on-result or refund terms for per-URL removals** (pattern 4), and a call as an **option, not a requirement**.

### 4.5 Messaging to avoid
1. **Unqualified "guaranteed removal" claims.** Many firms that use guarantee language contradict it elsewhere on their own sites: Minc ("can guarantee" for listed sites vs "not always guaranteed"), Reputation Rhino ("unconditional" and "100% … guaranteed removal" vs "no ethical … company can promise guaranteed removals"), Status Labs ("only firm that guarantees" vs "cannot guarantee specific outcomes"), Media Removal (30-day money-back vs "we do not promise permanent removal"). Platforms and Google make the final call. **Safer wording models:** Reputation911's "guarantee of action", Discoverability's per-URL outcome with a defined fallback (page 4+) and refund, and Erase and Guaranteed Removals' same-URL re-removal or per-item refund.
2. **Fake or unverifiable proof.** Several firms show "#1 rated by Newsweek" (NetReputation, InternetReputation), self-published "best of" lists that rank themselves first (Erase, Media Removal), conflicting stats (Minc 25k/50k/200k pieces; WebiMax 5,000 vs 10,000), dated awards (WebiMax 2021) and leftover placeholder text (WebiMax). The **FTC Consumer Reviews and Testimonials Rule** (in effect 21 Oct 2024) bans fake or AI-generated reviews and testimonials, undisclosed insider reviews and fake social-proof indicators, and allows civil penalties for knowing violations. The FTC sent warning letters in Dec 2025 ([FTC Q&A](https://www.ftc.gov/business-guidance/resources/consumer-reviews-testimonials-rule-questions-answers), [press release](https://www.ftc.gov/news-events/news/press-releases/2024/08/federal-trade-commission-announces-final-rule-banning-fake-reviews-testimonials), [Dec 2025 letters](https://www.ftc.gov/news-events/news/press-releases/2025/12/ftc-warns-10-companies-about-possible-violations-agencys-new-consumer-review-rule)). PMB should only show proof it can document: real anonymized before/after search screenshots with dates, and linked third-party reviews.
3. **Suppressing reviews or promising to remove legitimate ones.** The FTC rule also prohibits groundless legal threats or intimidation to get negative reviews removed. Removal offers should be limited to content that breaks platform policy or the law.
4. **Fear-led copy.** Examples: "The internet doesn't forget" (Erase) and "92% of users don't go past page 1" (WebiMax). A sourced statistic used to frame a problem is fine; alarm aimed at distressed buyers is not. PMB's audience is often in distress, and calm, specific language contrasts well.
5. **Promising tactics that risk Google penalties.** Selling "premium placements", backlink counts or scholarship sites as suppression deliverables can conflict with Google's **site reputation abuse** policy (in force since May 2024, clarified Nov 2024, EEA enforcement changes Aug 2026) and its link-scheme rules ([Google spam policies](https://developers.google.com/search/docs/essentials/spam-policies), [Nov 2024 update](https://developers.google.com/search/blog/2024/11/site-reputation-abuse), [Aug 2026 update](https://developers.google.com/search/blog/2026/08/update-site-reputation-policy)). Results that collapse after a penalty become refund disputes.
6. **"Cancel anytime" or "no contracts" copy that the ToS contradicts** (Reputation Pros). The copy and the contract should say the same thing.
7. **Reselling free tools at ORM prices.** Google's Results about you and data-broker tools at $39–$129/yr set buyer expectations. PMB should point to them or include them, not charge retainer prices for them.

### 4.6 Concrete implications for PMB (recommendations, not findings)
- **Positioning line, for example:** "See exactly what Google and AI say about you in about 20 minutes, with no sales call. We'll tell you what can actually be removed, what can only be pushed down, and what you can fix for free."
- **Scan report contents:** each first-page result labeled with a removal route or "suppress only"; an AI-answer snapshot (ChatGPT, Gemini, AI Overviews, Perplexity); presence gaps (GBP, knowledge panel, profiles, schema); free DIY links (Results about you and others); fixed-price next steps.
- **Starting price points to test, based on the bands above:**
  - **Protect:** about $99–$199/mo including AI-answer checks (vs Discoverability $99 without AI, and Reputation X $2k for AI monitoring).
  - **Repair, per URL:** about $499–$1,500 per URL with a written outcome definition and refund if it isn't met (vs $499 Discoverability and $1.5k–$5k others).
  - **Repair, suppression:** about $1,500–$3,000/mo, below the $3k entry most firms charge, with the minimum term stated up front.
  - **Build / Google Fix:** one-time around **$750–$1,500 for businesses** (GBP-led) and **$1,500–$2,500 for people and creators** (branded search, profiles, schema, press). This sits between $249 GBP gigs and $9k–$12k knowledge-panel retainers.
  - **Crisis:** a flat triage fee, then a custom quote. Don't try to compete on PR-firm retainers.
- **Guarantee wording:** scope it per URL, define the fallback outcome, and state the refund. Avoid the word "guaranteed" in headlines.
- **Proof:** only documented, dated, anonymized examples and links to third-party reviews. No "as seen in" logos without a linked article. No "#1" claims.

---

## 5. Unverified items and open questions
- **All prices and quotes** came from search-indexed copies, not live renders, and many pages are hundreds of days old. Re-check §1 in a browser before publishing any comparison.
- Reputation X visible-text vs structured-data offsets (Targeted $3k vs $5k; Core $3k vs $5k; knowledge panel tiers).
- The prices of Reputation Pros' Reddit & AI tiers 2 and 3 ($5k, $7k): only the $3k tier was clearly visible.
- ReputationDefender ORM pricing (only third-party estimates), whether its Report Card form needs email or phone, and its current privacy plan prices.
- BrandYourself's current prices ($99/yr Premium, $599/mo concierge, $2k/mo VIP may be stale).
- Erase.com's prices (its pages contradict each other) and its form fields.
- InternetReputation.com's money-back terms. All "#1 by Newsweek" claims.
- Trustpilot, Google and BBB ratings for every firm (badges seen, scores not independently checked).
- Birdeye and Podium prices (third-party estimates only).
- Whether any competitor offers bilingual service or a Miami-specific practice.
- Gen Digital ownership of ReputationDefender: confirmed through Norton branding and third-party sources, not on the RD site itself.
