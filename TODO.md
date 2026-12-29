# Kaosnet — Purge & Rebuild TODO

## Phase 0 — Core infra (SvelteKit)

- [x] Purge committed and pushed to origin/purge-rebuild (f6e83a5)
- [x] SvelteKit scaffold + Phase 0 core infra committed 9c7d1c2; pushed
- [x] pg→postgres driver switch committed f41dbb4e; pushed
- [x] Placeholder READMEs, better-auth deps, TODO reset committed c52350a; pushed; working tree clean, HEAD == origin/purge-rebuild

## Active — Phase 0 auth + jobs (per PURGE_AND_REBUILD_PLAN.md §7)

- [x] t1.5 Better Auth setup — `src/lib/auth/` (betterAuth config, drizzle adapter, magic-link sender), generated `src/lib/db/schema/auth.ts` (user/session/account/verification), `/api/auth/[...path]` route, identity.ts reduced to orgs, members rewired to auth `user`
- [x] t1.7 Postgres-backed job queue scaffold — `src/lib/jobs/` (types, queue with FOR UPDATE SKIP LOCKED claim + exponential-backoff retry policy, worker tick/loop), pure unit tests; consistent initial migration regenerated (13 tables incl. auth models)

## Active — SvelteKit 3.x toolchain migration

- [x] Peer-coherent stack: kit 2→3.7.0, vite 6→8.4.6, plugin-svelte 4→7.4.0, TS 5→6.0.3, adapter-auto 4→10.0.0; svelte 5.63.0 and vitest 4.1.12 already satisfied kit 3 peers; security overrides in pnpm-workspace.yaml kept (kit overrides now no-ops)
- [x] kit 3 config move: `svelte.config.js` removed; config passed via `sveltekit(...)` plugin in `vite.config.ts` (preprocess, adapter, alias, prerender). kit 3 errors on the config file's presence
- [x] kit 3 `$lib` removal: sole import migrated to `#lib/auth` via package.json `imports` (runtime) + tsconfig paths (typecheck); vestigial `$lib` tsconfig paths removed. `@/` alias kept (kit-deprecated but documented; 20 files use it)
- [x] Lazy init so build-time route analysis and DB-less tests import cleanly: `src/lib/db/index.ts` (proxy client, env error on first query) and `src/lib/auth/index.ts` (`getAuth()`; better-auth validates secret at config time)
- [x] Gates on final head: build ✔, typecheck clean (TS 6), lint 0/0 (64 files), 50/50 tests
- [x] Runtime re-verified against throwaway Postgres 17 after migration: sign-up, sign-in+cookie, get-session persistence, magic-link request + verification row (4/4)
- Note: two advisory kit 3 build warnings remain by design — deprecated `config.alias` (documented in vite.config.ts) and `tsconfig_extends_missing` (standalone tsconfig kept; `$app/tsconfig` opt-in is a Phase 1 candidate)

## Active — Phase 1: identity + flywheel data model (plan §7)

- [x] Identity domain: `roles` (global canonical definitions; unique name + permissions jsonb mirroring `tenancy/roles.ts` defaultRoles()), `members` (one membership per org+user; role fk `restrict`), `invitations` (org-scoped; unique token, expires_at, accepted_at, invited_by `set null`)
- [x] Flywheel domain: existing `leads` + new `enrichment_events`, `audits`, `reports`, `proposals`, `clients`, `snapshots`, `nurture_jobs`, `metrics`, `alerts` — all org-scoped via account_id cascade; append-only entities (enrichment_events, snapshots, metrics) carry no updatedAt
- [x] Scaffold `audit_scopes` superseded by plan's `audits` (no code referenced it); dropped by migration 0002
- [x] Migrations checked in: `0001_phase1-identity-flywheel` (12 tables + fks), `0002_drop-superseded-audit-scopes`; re-running generate confirms "No schema changes" (snapshot consistency)
- [x] Gates: typecheck clean, lint 0/0 (64 files), 50/50 tests, build ✔
- [x] Runtime verified vs throwaway Postgres 17: full chain 0000→0002 applies on a fresh DB (24 tables); role-delete `restrict` enforced; org delete cascades members+invitations; global roles survive
- Note: drizzle-kit 0.31 prompts interactively (no TTY) when one generate has both drops and creates; worked around with two tool-generated migrations (creates first, drop-only second)
- Note: tenancy lib rewiring (`members.ts` off the `user.accountId` stopgap onto the real tables) deferred to Phase 2 API framework per plan staging (done in Phase 2)

## Active — Phase 2: versioned API framework + AI chatbot (plan §7)

- [x] API framework: `src/lib/api/` — error envelope (`ApiError` + code→status map), response envelope, SSE frame parser/formatter (chunk-boundary safe), Better Auth session + org-membership resolver (`requireSessionMembership`, role hierarchy), org-scoping helpers
- [x] Versioned routes: `GET /api/v1` (machine-readable catalog), `GET /api/v1/me` (session + memberships), `POST /api/v1/chat` (visitor chat, org-scoped public, CORS `*`, SSE stream delta/tool/done/error), `GET /api/v1/chat/conversations` + `GET /api/v1/chat/conversations/:id` (member, org-scoped)
- [x] OmniRoute client: `src/lib/ai/omniroute.ts` — OpenAI-compatible `/v1/chat/completions` streaming with fragmented tool-call accumulation, `DONE` sentinel handling, env config (`OPENAI_API_KEY`/`OPENAI_BASE_URL`/`OPENAI_MODEL`)
- [x] Chatbot agent: `src/lib/chatbot/agent.ts` — server-owned conversation history, tool loop (`MAX_TOOL_ITERATIONS = 4`), tools: `capture_lead` (leads row), `book_appointment` (alerts row type `appointment_request`), `escalate` (alerts row type `escalation`), `show_case_study` (kept testimonials as social proof); `src/lib/chatbot/tools.ts` argument validation; `src/lib/chatbot/persistence.ts` org-namespaced tables
- [x] Chatbot schema: `chatbot_conversations` + `chatbot_messages` (org-scoped, toolCalls audit jsonb), migration `0003_phase2-chatbot` (DDL-only; re-run confirms no schema changes)
- [x] Rebuilt chat widget: `src/lib/chatbot/chat-widget.svelte` (Svelte 5 runes; SSE consumer; visitor id in localStorage; a11y-clean) + demo page `/chat?orgId=...`
- [x] Plugin context seam: `src/lib/plugins/context.ts` — org-bound auth/db/context factory for Phase 3 plugins (role hierarchy checks)
- [x] Tenancy rewired onto real tables: `members.ts` off the `user.accountId` stopgap onto `members`/`roles`; `isRole` hierarchy in `roles.ts`; role seeding via one multi-row insert
- [x] API docs: `docs/api-v1.md` (endpoints, envelope, error codes, SSE events, config, embedding)
- [x] Gates: typecheck clean, lint 0/0 (87 files), 94/94 tests (30 new: SSE parser, tool validation, OmniRoute protocol, plugin context), build ✔
- [x] Runtime verified vs throwaway Postgres 17 + protocol-faithful mock gateway: full agent loop (streamed deltas → fragmented `capture_lead` tool call → executor wrote lead row → second leg received tool result with leadId → final answer), conversation resume, member endpoints with real Better Auth session (sign-up → membership → `/me`/conversations), error paths (unknown org 404, missing message 400, cross-visitor conversation hijack 404), CORS preflight + ACAO on error responses, `/chat` demo page renders
- Note: live OmniRoute verification deferred — no gateway credentials in this environment (plan §8 open item); mock verified the exact OpenAI-compatible wire protocol the client speaks
- Note: Better Auth session tokens are signed (`X.Y`), so hand-seeded `session` rows do not resolve; member-endpoint verification uses the real sign-up flow instead

## Verification

- [x] pnpm typecheck clean
- [x] pnpm lint clean (0 warnings / 0 errors)
- [x] pnpm test passes (12 files, 94 tests)
- [x] Runtime verified against throwaway Postgres 17 (docker): queue claim/retry/cancel/concurrent-SKIP-LOCKED + auth sign-up/sign-in/session/magic-link (6/6) + Phase 2 chatbot agent loop, member API, error paths, CORS
- [x] dev.db NOT committed to git

## Delivery

- [x] Commit + push purge-rebuild (8249cb4 → origin/purge-rebuild)
- [x] Mark purge-rebuild as the active branch (repo default branch; was kaosnet-main)
- [x] Full-loop gate: no merge PR — the work IS the repo's default/mainline branch; exact-head local evidence verified (typecheck, lint 0/0, 50 unit tests, 6/6 runtime vs Postgres 17). Legacy kaosnet-main branch left intact as history.
