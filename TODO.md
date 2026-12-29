# Kaosnet — Purge & Rebuild TODO

## Phase 0 — Core infra (SvelteKit)

- [x] Purge committed and pushed to origin/purge-rebuild (f6e83a5)
- [x] SvelteKit scaffold + Phase 0 core infra committed 9c7d1c2; pushed
- [x] pg→postgres driver switch committed f41dbb4e; pushed
- [x] Placeholder READMEs, better-auth deps, TODO reset committed c52350a; pushed; working tree clean, HEAD == origin/purge-rebuild

## Active — Phase 0 auth + jobs (per PURGE_AND_REBUILD_PLAN.md §7)

- [x] t1.5 Better Auth setup — `src/lib/auth/` (betterAuth config, drizzle adapter, magic-link sender), generated `src/lib/db/schema/auth.ts` (user/session/account/verification), `/api/auth/[...path]` route, identity.ts reduced to orgs, members rewired to auth `user`
- [x] t1.7 Postgres-backed job queue scaffold — `src/lib/jobs/` (types, queue with FOR UPDATE SKIP LOCKED claim + exponential-backoff retry policy, worker tick/loop), pure unit tests; consistent initial migration regenerated (13 tables incl. auth models)

## Verification

- [x] pnpm typecheck clean
- [x] pnpm lint clean (0 warnings / 0 errors)
- [x] pnpm test passes (8 files, 50 tests)
- [x] Runtime verified against throwaway Postgres 17 (docker): queue claim/retry/cancel/concurrent-SKIP-LOCKED + auth sign-up/sign-in/session/magic-link (6/6)
- [x] dev.db NOT committed to git

## Delivery

- [x] Commit + push purge-rebuild (8249cb4 → origin/purge-rebuild)
- [x] Mark purge-rebuild as the active branch (repo default branch; was kaosnet-main)
- [x] Full-loop gate: no merge PR — the work IS the repo's default/mainline branch; exact-head local evidence verified (typecheck, lint 0/0, 50 unit tests, 6/6 runtime vs Postgres 17). Legacy kaosnet-main branch left intact as history.
