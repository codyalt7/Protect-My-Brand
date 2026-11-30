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

The endpoint runs the same check on every report: the response carries `readiness` (`ready`, `missing[]`), and the team gets an email when a must item is missing. Once the scanner is complete, setting `REQUIRE_SCANNER_READY=1` in Vercel makes the endpoint refuse incomplete reports with `422` instead of delivering them.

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

## Testing without emailing anyone

The endpoint is live, so a test report sends a real email. For tests, set `recipient.email` to your own inbox, or to an address at `example.com` (or any `.test` domain): those are accepted, saved and scored, but no email is sent. Use a `report_id` starting with `TEST-` and tell us, so we can remove the test rows.

## Testing on our side

`npm run test:flows` covers the signature, refusals, duplicate protection, scoring, private links and the report flow. On 30 Nov 2026 a signed copy of `samples/business-build.json` was delivered end to end through the live site to Resend's test inbox: Repair Core, rule R7, report email delivered, private link working. The test data was then removed.
