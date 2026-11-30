# Scanner hand-off: sending a finished report to the site

**Status:** live and tested, 30 Nov 2026. Once a report is approved, the scanner sends it here instead of emailing a PDF. The site then:
- checks it;
- scores it and picks the plan (the scoring and plan-rule docs in this folder);
- renders the branded report;
- adds this site's checkout links for the chosen plan;
- emails the report from `mail.protectmybrand.com`;
- follows up on day 2 and day 5.

## Request

```
POST https://www.protectmybrand.com/api/scan-complete
     (use www: the bare domain redirects, and a redirected POST can lose its body)
Content-Type: application/json
x-pmb-timestamp: <unix seconds>
x-pmb-signature: sha256=<hex HMAC-SHA256 of "<timestamp>.<raw body>">

<report-kit JSON: schema/audit-report.schema.json, fields in SCANNER-FIELDS.md>
```

**Signing**
- The key is the shared secret `SCAN_HANDOFF_SECRET`. On our side it's in Vercel (project `protect-my-brand-v2`, Settings → Environment Variables), where an owner can copy it. Store it on the scanner side as an environment variable; never in code.
- Requests older than 5 minutes are refused, so sign each request just before sending it.

**What the site reads from the report**
- `report_id`: use the site's `submission_id` so payments and follow-ups link to the audit.
- `recipient.email`, plus `recipient.first_name` when known.
- `subject.name`, `subject.audit_type`, and the rest of the schema.
- Leave `engagement` empty unless a strategist chose the plan. The site ignores any checkout links the scanner sends and fills in its own.

## Before sending: the readiness check

Valid isn't the same as complete. `render.mjs --strict` checks the format; this checks that nothing the report shows is missing:

```
node report-kit/readiness.mjs audit.json
```

It lists each item with ✓ or ✗ and exits 1 if any **must** item fails:
- AI answers were checked;
- the AI Overview on page one has its text and sources;
- at least one AI assistant (ChatGPT, Perplexity, Gemini or Copilot) was asked;
- every AI answer has an assessment and a note;
- page-one results have snippets and positions;
- the audit type is set;
- presence is filled in;
- business audits have the Business Profile.

**Should** items cover the rest: ChatGPT by name, citations, star ratings, news dates, search context, removal notes and what's working.

The endpoint runs the same check on every report, and the response carries `readiness` (`ready`, `missing[]`).

**Incomplete reports are refused** (`REQUIRE_SCANNER_READY=1`, on since 30 Nov 2026):
- a report missing a must item gets `422` with the list, and nothing is saved or sent;
- the team gets an email that a customer's report is waiting;
- the scanner adds what's missing and sends it again;
- the test receiver answers the same way, so you see it in staging first.

Should items never block.

## Responses

| Status | Meaning | Scanner should |
|---|---|---|
| `202` | Accepted. Body: `{ ok, audit_id, plan, rule, warnings[], readiness }`. The report email goes out within a minute | Mark delivered; fix anything in `readiness.missing` for the next scan |
| `200` with `duplicate: true` | This `report_id` was already delivered; nothing was sent again | Mark delivered |
| `422` | The report didn't pass the checks. Body: `{ errors[] }`, the same messages `render.mjs --strict` prints (or the readiness gaps, when `REQUIRE_SCANNER_READY=1`) | Fix and resend; nothing was saved |
| `401` | Bad or stale signature | Check the secret and the clock |
| `400` | Missing `report_id`, `subject.name` or `recipient.email`, or the JSON doesn't parse | Fix and resend |
| `5xx` | Temporary failure | Retry with backoff; it's safe to resend |

## Node example (scanner side)

```js
const crypto = require('crypto');
async function sendReport(report) {
  const body = JSON.stringify(report);
  const ts = Math.floor(Date.now() / 1000);
  const sig = crypto.createHmac('sha256', process.env.PMB_REPORT_HANDOFF_SECRET).update(`${ts}.${body}`).digest('hex');
  const res = await fetch(process.env.PMB_REPORT_HANDOFF_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-pmb-timestamp': String(ts), 'x-pmb-signature': `sha256=${sig}` },
    body,
  });
  const out = await res.json().catch(() => ({}));
  if (res.status === 202 || (res.status === 200 && out.duplicate)) return out;
  throw Object.assign(new Error(`hand-off ${res.status}`), { status: res.status, details: out });
}
```

## Test receiver (staging): nothing saved, nothing sent

```
POST https://www.protectmybrand.com/api/scan-check            (add ?render=1 to get the rendered report back)
```

- **Same request as the real one,** but signed with its own secret, `SCAN_CHECK_SECRET`. The live hand-off secret is refused here, and this secret is refused by `/api/scan-complete`, so a staging scanner can never deliver a real report.
- **Runs the full check:** the schema, the strict rules, the scores, the plan choice and readiness. It renders the report and email exactly as a customer would see them.
- **No side effects:** it writes nothing to the database or storage, sends no email or team alert, and starts no follow-up. There is no test data to keep apart, because nothing is kept.
- **Responses:**
  - `200 { dry_run: true, plan, rule, scores, email_subject, warnings[], readiness }`, plus `files` with `?render=1`;
  - `422 { errors[] }` when the report doesn't pass;
  - `401` for a wrong signature.
- **The secret:** an owner copies `SCAN_CHECK_SECRET` from Vercel (project `protect-my-brand-v2`, Settings → Environment Variables) and shares it privately. Store it on the scanner side as `PMB_REPORT_HANDOFF_SECRET` in staging only, with `PMB_REPORT_HANDOFF_URL` set to this URL.

## "Which one is you?" (common names)

When a quick first pass finds several people with the subject's name, and nothing the person gave us (city, workplace, profile, website) settles it, pause the scan and ask them before running the full search.

**1. Ask:** `POST https://www.protectmybrand.com/api/identity-check`, signed exactly like the report hand-off.
- The body:
```json
{
  "report_id": "<the site's submission_id>",
  "recipient": { "email": "...", "first_name": "Riley" },
  "subject": { "name": "Riley Morgan", "location": "Austin, TX" },
  "candidates": [
    { "id": "a", "title": "Riley Morgan | Realtor in Columbus, OH", "url": "https://...", "publisher": "Morgan Home Group", "snippet": "...", "location": "Columbus, OH" },
    { "id": "b", "title": "Riley Morgan (@rileymorgan.studio)", "url": "https://...", "snippet": "Brand designer in Austin." }
  ],
  "question": "optional: your own one-line question"
}
```
- Send 2 to 8 candidates, each a different person. Use identifying pages: profiles, employer or business pages, team pages. **Never send harmful results** (court records, complaints, arrests) about anyone; the person sees these cards.
- Responses: `202 { ok, status: "pending" }`, or `200 { duplicate: true, status, answer? }` if you already asked. `422 { errors[] }` lists what to fix.
- What happens next: the site saves the question and emails the person a private link, "Which Riley Morgan are you?". The page shows each candidate like a Google result with "This is me" / "Not me", a "None of these are me" box, and a free-text detail. A reminder goes after 2 days. If there's still no answer after 5, the team gets an alert.
- Signed with `SCAN_CHECK_SECRET`, it's a dry run: nothing is saved or sent. Add `?render=1` to get the page back.

**2. Get the answer.** Either way works:
- poll `POST /api/identity-status` with `{ "report_id": "..." }`, signed the same way. It answers `{ status: "pending" | "answered", answer?: { mine[], not_mine[], none, detail } }`;
- or give Cody a callback URL. The site then POSTs `{ report_id, status, answer, answered_at }` to it, signed with `SCAN_HANDOFF_SECRET`, as soon as the person answers (set as `SCANNER_IDENTITY_CALLBACK_URL`).

**3. Continue.** Run the full scan anchored on the candidates marked `mine` (their URLs and details count as confirmed), and treat `not_mine` as `not_you`. If `none` is true, the team is alerted; search again using `detail`.

## Testing without emailing anyone

Use the test receiver above for development. On the live endpoint, a test report sends a real email. For tests, set `recipient.email` to your own inbox, or to an address at `example.com` (or any `.test` domain): those are accepted, saved and scored, but no email is sent. Use a `report_id` starting with `TEST-` and tell us, so we can remove the test rows.

## Testing on our side

`npm run test:flows` covers the signature, refusals, duplicate protection, scoring, private links and the report flow. On 30 Nov 2026 a signed copy of `samples/business-build.json` was delivered end to end through the live site to Resend's test inbox: Repair Core, rule R7, report email delivered, private link working. The test data was then removed.
