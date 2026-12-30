# API v1

The versioned HTTP API for the Kaosnet platform. Every endpoint lives under
`/api/v1/`; breaking changes ship as `/api/v2/`. Responses use one envelope:

- Success: `{ "data": ... }`
- Failure: `{ "error": { "code": "...", "message": "...", "details": ... } }`

Error codes: `bad_request` (400), `unauthorized` (401), `forbidden` (403),
`not_found` (404), `conflict` (409), `payment_required` (402, paywalled
artifacts until Phase 4 billing), `internal` (500).

`GET /api/v1` returns a machine-readable catalog of the endpoints below.

## Auth

Two trust levels:

1. **Public, org-scoped.** Visitor endpoints (the embeddable chat) identify
   the organization by its id in the request body. No session, no cookies.
   These endpoints answer CORS preflights so an embed on any origin works.
2. **Session + membership.** Member endpoints require a Better Auth session
   cookie (from `/api/auth/...` sign-in) and an org membership row. The
   caller's role comes from the `members`/`roles` tables. Pass `?orgId=<uuid>`
   to select among memberships; without it the first membership is used.

## Endpoints

### GET /api/v1

The endpoint catalog. Public.

### POST /api/v1/chat

Visitor chat with the organization's AI chatbot. Public, org-scoped.

Request body:

```json
{
  "orgId": "<org uuid, required>",
  "visitorId": "<persistent per-visitor token, required, max 128 chars>",
  "message": "<the visitor's latest message, required, max 8000 chars>",
  "conversationId": "<uuid, optional; resumes an existing conversation>"
}
```

The server persists the turn, runs the agent (OmniRoute with tool-calling)
and streams the reply as Server-Sent Events (`text/event-stream`):

| Event   | Data                                                  | Meaning                     |
| ------- | ----------------------------------------------------- | --------------------------- |
| `delta` | `{"text":"..."}`                                      | Incremental assistant text  |
| `tool`  | `{"name":"capture_lead"}`                             | A tool executed mid-turn    |
| `done`  | `{"conversationId","messageId","truncated"}`          | Turn complete, persisted    |
| `error` | `{"code","message"}`                                  | Mid-stream failure          |

The assistant can run four tools on the visitor's behalf:
`capture_lead` (records a lead), `book_appointment` (records a request),
`escalate` (alerts the team) and `show_case_study` (shares client quotes).
Failures before the stream opens (bad body, unknown org, unconfigured
backend) answer with the JSON error envelope instead of a stream.

### GET /api/v1/me

Session + membership. Returns `{ user, session, memberships }` where each
membership carries `orgId`, `orgName`, `orgSlug` and `role`.

### GET /api/v1/chat/conversations

The org's chatbot conversations, newest activity first, with message counts.
Optional `?orgId=<uuid>`.

### GET /api/v1/chat/conversations/:id

One conversation (org-scoped; another org's id is a 404) with its full
message history. Assistant messages carry a `toolCalls` audit array when the
agent ran tools during that turn.

## Scheduling (native booking)

The scheduling plugin's public booking surface. All times are UTC wall-clock
(organization timezone support is a Phase 4 concern). Demo page:
`/book?orgId=<uuid>`.

### GET /api/v1/scheduling/catalog

The org's bookable services with their weekly availability windows. Public,
org-scoped (`?orgId=<uuid>`). CORS-enabled.

### GET /api/v1/scheduling/slots

Open booking slots for one service over the next N days. Public, org-scoped.
Query: `?orgId=<uuid>&serviceId=<uuid>&days=<1-60, default 14>`. Slots are
duration-length windows inside the org's weekly availability, minus existing
bookings, sorted by start time.

### POST /api/v1/scheduling/bookings

Create a booking request. Public, org-scoped. CORS-enabled.

```json
{
  "orgId": "<org uuid, required>",
  "serviceId": "<service uuid, required>",
  "visitorName": "<required, max 200 chars>",
  "visitorEmail": "<required, valid email>",
  "visitorPhone": "<optional, max 40 chars>",
  "scheduledAt": "<ISO timestamp, required; must be an open slot>",
  "notes": "<optional, max 2000 chars>"
}
```

400 when the slot is outside the service's availability windows or not
open; 409 when it overlaps an existing booking. Success answers
`{ id, startsAt, endsAt, status: "pending", message }` and raises a
flywheel alert for the org.

### GET /api/v1/scheduling/bookings

Session + membership. The org's bookings. Optional `?orgId=`, `?status=`
(pending/confirmed/cancelled/completed), `?leadId=`.

### PATCH /api/v1/scheduling/bookings/:id

Session + membership. Booking status transition. Body:
`{ "status": "confirmed" | "cancelled" | "completed" }`. Cancelled and
completed bookings are terminal.

### GET /api/v1/scheduling/services

Session + membership. The org's services, active and inactive.

### POST /api/v1/scheduling/services

Session + membership. Body: `{ name, description?, durationMinutes? }`
(default duration 30; integer 5–480).

### PATCH /api/v1/scheduling/services/:id

Session + membership. Update `name`, `description`, `durationMinutes`,
`isActive`.

### DELETE /api/v1/scheduling/services/:id

Session + membership. Deactivates (does not delete; bookings reference
services with `restrict`). 409 while upcoming bookings exist.

### GET /api/v1/scheduling/availability

Session + membership. Weekly availability windows. Optional `?orgId=`,
`?serviceId=`.

### POST /api/v1/scheduling/availability

Session + membership. Body: `{ serviceId, weekday (0=Sunday..6=Saturday),
startTime "HH:MM", endTime "HH:MM" }` (UTC wall-clock).

### DELETE /api/v1/scheduling/availability/:id

Session + membership. Remove one availability window.

## Site Template Generator

Demo page: `/templates` (member-side; sign in first).

### GET /api/v1/templates

Session + membership. The org's scraped demos, newest first. Optional
`?orgId=`.

### POST /api/v1/templates

Session + membership. Scrape a URL into a demo. Body: `{ "url": "<http(s)>" }`.
The server fetches behind an SSRF guard (private/loopback/link-local/reserved
addresses rejected at every hop), 2 MB body cap, 15 s timeout, max 3
redirects. Extraction (title, meta, OG, favicon, headings, colors, link
counts) feeds the preview tokens the demo page renders. The generated source
code is **not** stored: it regenerates from the preview tokens behind the
paywall (Phase 4).

### GET /api/v1/templates/:id

Session + membership. One demo with its preview tokens (org-scoped; another
org's id is a 404).

### GET /api/v1/templates/:id/source

Session + membership. The paywalled generated source code. 402
`payment_required` until Phase 4 billing flips the entitlement
(`src/lib/billing/entitlements.ts`).

## Deep SEO Audit

Demo page: `/audit?orgId=<uuid>`. Reuses the flywheel `audits` + `reports`
tables (`scopeType: 'seo'`).

### POST /api/v1/seo-audits

Run a deep SEO audit. Public, org-scoped. CORS-enabled.

```json
{
  "orgId": "<org uuid, required>",
  "url": "<site url to audit, required>",
  "contact": {
    "name": "<required>",
    "email": "<required, valid email>",
    "businessName": "<required>",
    "county": "<required>",
    "website": "<optional>"
  }
}
```

The lead-gen hook: one lead per org + email (repeat audits reuse the lead).
The server fetches the URL (same SSRF guard and caps as the template
generator), runs the 12-check engine (HTTPS, noindex, title, H1, meta
description, image alt, canonical, viewport, page weight, Open Graph,
structured data, html lang), stores the full results + report, raises the
org alert, and answers the **free teaser**:

```json
{
  "auditId": "<uuid>",
  "reportId": "<uuid>",
  "leadId": "<uuid>",
  "teaser": { "score": 0, "summary": {...}, "findings": [...], "fullReportLocked": true },
  "fullReportLocked": true
}
```

### GET /api/v1/seo-audits

Session + membership. The org's SEO audits, newest first. Optional `?orgId=`.

### GET /api/v1/seo-audits/:id

Session + membership. One audit with its full check results and report
content (org-scoped; another org's id is a 404).

### GET /api/v1/seo-audits/:id/report.pdf

Session + membership. The paywalled full audit PDF (pdfkit). 402
`payment_required` until Phase 4 billing flips the entitlement.

## Configuration

The chat backend is OmniRoute (OpenAI-compatible `/v1/chat/completions`):

| Variable          | Purpose                                  | Default                      |
| ----------------- | ---------------------------------------- | ---------------------------- |
| `OPENAI_API_KEY`  | Gateway key (required; never sent to the browser) | none                  |
| `OPENAI_BASE_URL` | Gateway base URL                        | `https://api.openai.com/v1`  |
| `OPENAI_MODEL`    | Model id                                 | `gpt-4o-mini`                |
| `DATABASE_URL`    | Postgres connection                      | none (required at runtime)   |
| `BETTER_AUTH_SECRET` | Better Auth session secret            | none (required at runtime)   |

## Embedding the widget

The Svelte chat widget (`src/lib/chatbot/chat-widget.svelte`) mounts with an
org id and talks to this API:

```svelte
<script lang="ts">
  import ChatWidget from '@/lib/chatbot/chat-widget.svelte'
</script>

<ChatWidget orgId="00000000-0000-0000-0000-000000000000" />
```

The demo page `/chat?orgId=<uuid>` mounts the same widget. Visitor identity
persists in `localStorage` under `kaosnet.chat.visitorId`, so a returning
visitor resumes their conversation server-side.