# API v1

The versioned HTTP API for the Kaosnet platform. Every endpoint lives under
`/api/v1/`; breaking changes ship as `/api/v2/`. Responses use one envelope:

- Success: `{ "data": ... }`
- Failure: `{ "error": { "code": "...", "message": "...", "details": ... } }`

Error codes: `bad_request` (400), `unauthorized` (401), `forbidden` (403),
`not_found` (404), `conflict` (409), `internal` (500).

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