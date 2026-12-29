# TODO — Kaosnet SvelteKit purge-rebuild

## Phase 0 — Core Infrastructure (in progress)
- [ ] t1.5 Better Auth setup — create src/lib/auth/ per plan
- [ ] t1.7 Postgres-backed job queue scaffold — scaffold queue runner/worker per plan
- [ ] Verify: pnpm typecheck, pnpm lint clean (0 warnings), pnpm test
- [ ] Commit + push purge-rebuild; open PR; run full-loop lifecycle gate (t5096 + GH#5317)
- [ ] Mark purge-rebuild as the active branch

## Notes
- PURGE_AND_REBUILD_PLAN.md is the single source of truth; do not port/convert anything not in the plan
- plan-marketing.md kept as vision source of truth; do not purge
- Working tree clean at f41dbb4 matching origin/purge-rebuild
