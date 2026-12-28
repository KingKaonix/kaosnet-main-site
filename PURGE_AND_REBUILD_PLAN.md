# Kaosnet — Purge & Rebuild Plan (Svelte)

> **Single source of truth.** This document is the authoritative plan for completely purging the `kaosnet-main-site` repo and starting fresh, following `plan-marketing.md` as the governing vision. It supersedes every prior artifact (`_bmad-output/`, `_bmad/`, old `plan.md`, `TODO.md`, `todo/`, `MODELS.md`). If a decision is not recorded here, it is not decided. Nothing gets rebuilt until this plan is approved.
>
> **Source of truth:** `plan-marketing.md` (vision, products, architecture, build sequence).
> **Technical foundation:** `plan.md` (§8 keep / rebuild / discard, §5 architecture, §6 locked decisions, §9 build sequence).
> **UI framework pivot:** Svelte / SvelteKit replaces Next.js 16 (user decision, 2026-12-28).
> **Coding conventions:** CLAUDE.md (adapted: SvelteKit instead of Next.js, pnpm only, oxlint/oxfmt, TypeScript strict, server-first by default).

---

## 1. Aim

Completely purge the repo of all backend, data layer, business logic, BMAD artifacts, and legacy integrations, then start fresh with a greenfield rebuild. The UI layer is reimplemented in **Svelte** (not kept as-is React/Next.js), while the copy/content, design tokens, and brand assets carry over. Everything else is rebuilt per `plan-marketing.md` and `plan.md`.

> `plan-marketing.md` §1: *"Zero-code reuse – fresh, clean code – no legacy baggage."* and *"UI-only kept – Design system, components, and copy stay identical – brand consistency."*
>
> `plan.md` §8: **Keep:** UI (components, page shells, design system, content/copy). **Rebuild:** everything else — data layer, business logic, API, auth, jobs, and the four products. **Discard:** old backend, in-memory stores, fake audit queue, Cal.com integration, BMAD docs, `dev.db` committed to git.

Because the UI framework changes to Svelte, the existing React/Next.js component files cannot be kept verbatim — they are reimplemented as Svelte components. What *is* kept verbatim: copy/content in `src/content/`, design tokens, brand assets in `public/`, and site config.

---

## 2. Guiding constraints (hard, from plan.md §2 + Svelte pivot)

| # | Constraint | Source |
|---|-----------|--------|
| C1 | **Greenfield rebuild.** Zero code reuse from previous builds except copy/content, design tokens, and brand assets. Everything else (including UI components) is rebuilt from scratch in Svelte. | plan.md §2 + user pivot |
| C2 | **UI reimplemented in Svelte.** No Next.js/React code is reused. SvelteKit for pages, server endpoints, and layout. | user pivot |
| C3 | **Native scheduling/booking.** No Cal.com or any third-party booking. Built in-house. | plan.md §2 |
| C4 | **No BMAD.** This plan replaces the BMAD structure entirely. | plan.md §2 |
| C5 | **Plan-first.** Nothing is built until this plan is approved. | plan.md §2 |
| C6 | **pnpm only.** Node 24+, pnpm 12+. Never npm or yarn. | CLAUDE.md |
| C7 | **TypeScript strict.** `any` is a lint error. `import type` for type-only imports. | CLAUDE.md |
| C8 | **Oxlint + oxfmt.** No ESLint, Prettier, or typescript-eslint. | CLAUDE.md |
| C9 | **SvelteKit.** Read bundled SvelteKit docs before writing Svelte code. `svelte.config.js` sets up the adapter. | user pivot |
| C10 | **No em dashes.** Use hyphen or rephrase. Title Case for labels. English only. | CLAUDE.md |

---

## 3. Products (SKUs) — from plan-marketing.md §2–§4 & plan.md §3

Each product is a separate SKU and a modular plugin. Enterprise consulting sits on top.

| # | Product | Purpose | Delivery |
|---|---------|---------|----------|
| 1 | **AI Chatbot** | Conversational conversion engine; guides visitors to convert + showcases tech | Widget / headless API |
| 2 | **Native Scheduling / Booking** | Automated appointment booking (in-house, no Cal.com) | Widget / headless API |
| 3 | **Site Template Generator** | URL → scrape → ready-to-run demo in our design | Full-site / template |
| 4 | **Deep SEO Audit** | Ranking + competitor analysis; free teaser → paywalled PDF | Widget / headless API |
| — | **Enterprise Consulting** | Custom-scoped full-service delivery | Custom |

Chatbot tools (OmniRoute-brained): `book_appointment`, `capture_lead`, `escalate`, `show_case_study`.

---

## 4. Architecture (bottom-up) — from plan-marketing.md §1 & plan.md §5

```
1. Data Layer          PostgreSQL + Drizzle + checked-in migrations. One source of truth. No in-memory state.
2. Identity/Tenancy    Better Auth: users, orgs, roles, sessions, magic links. Org-scoped roles.
3. Jobs & Workflow     Postgres-backed durable queue + workers. No fake sleeps.
4. Core Domain         Pure TypeScript, framework-agnostic; flywheel + product logic.
5. API                 Versioned, documented, authenticated. The crown jewel.
6. Plugin System       Every product implements a uniform contract (manifest, data model, API endpoints, widget, jobs, event hooks).
7. Embedding Runtime   Widget SDK (script-tag/iframe/shadow-DOM) that drops into client sites.
8. UI                  SvelteKit frontend, thin layer calling the API.
```

Plugin contract (plan.md §5.1): manifest, data model (namespaced tables scoped by `org_id`), API endpoints, optional widget, optional jobs, event hooks (`lead.captured`, `client.created`, …).

Tenancy (plan.md §5.2): org = client business; users join orgs with roles (owner/admin/member); every product's config + data scoped by `org_id`; white-label = org-level branding/theme.

Data domains (plan.md §5.3): `identity`, `flywheel`, `products`, `billing`, `jobs`.

Locked decisions (plan.md §6): OmniRoute chatbot inference; subscription billing (recommended); Drizzle ORM; PostgreSQL; native scheduling; pdfkit for PDF.

---

## 5. File-by-file Keep / Purge / Rebuild matrix

### 5.1 KEEP — carried over verbatim (copy, tokens, brand assets, config)

These are the only things kept as-is. Everything in `src/app/`, `src/components/` (React/Next.js) is **rebuilt in Svelte**, not kept.

**`src/content/` (copy — one typed file per section)**
- `agents.ts`, `app-starter.ts`, `cta.ts`, `faq.ts`, `features.ts`, `hero.ts`, `integrations.ts`, `navigation.ts`, `not-found.ts`, `pricing.ts`, `steps.ts`, `testimonials.ts`
- `content.test.ts` (copy rules: no em/en dashes, Title Case labels)
- `images/*` (screenshots, imported statically)

**`src/config/`**
- `site.ts` — siteConfig (name, title, description, keywords, links, lastUpdated)

**`public/` (brand assets)**
- `brand/` (7ovr-logo-512.png, 7ovr-mark.svg)
- `bg1.jpg`, `bg6.jpg`, `favicon.png`, `logo.png`, `logo-square.jpg`
- `.gitkeep`

**`src/lib/` (pure utilities — framework-agnostic, kept if they don't import Next.js)**
- `utils.ts` (`cn`)
- `site-url.ts` + `site-url.test.ts` (getSiteUrl, isIndexable)
- `inline-code.tsx` + `inline-code.test.tsx` (withInlineCode / stripInlineCode) — reimplemented if it imports React; keep logic
- `theme-tokens.ts` + `theme-tokens.test.ts` (OG theme token converter)

**Config / tooling (kept, may be revised)**
- `package.json` — revise dependencies (SvelteKit + Drizzle + Better Auth; remove Next.js/React/purged backend deps)
- `tsconfig.json`, `tailwind.config.js`, `postcss.config.mjs`
- `vitest.config.ts`, `playwright.config.ts`
- `.oxlintrc.json`, `.oxfmtrc.json`
- `skills-lock.json`, `.agents/`, `.claude/` (vendored skills — identical copies, never hand-edited)
- `CLAUDE.md` — revise for SvelteKit (Next.js constraints removed)
- `AGENTS.md`, `README.md`, `CONTRIBUTING.md`, `LICENSE`, `SECURITY.md`
- `.github/` (CI workflow, issue templates, PR template, assets)
- `.gitignore`, `.gitattributes`
- `renovate.json`, `.npmrc`, `pnpm-workspace.yaml`
- `lighthouserc.json`

**`e2e/` (Playwright checks — kept, rewritten for SvelteKit routes)**
- `guidelines.spec.ts`, `interactions.spec.ts`, `no-javascript.spec.ts`, `seo.spec.ts`

### 5.2 REBUILD — UI layer reimplemented in Svelte (existing React/Next.js files purged, rebuilt as Svelte)

**`src/app/` (Next.js app router — purge all, rebuild as SvelteKit routes)**
- `layout.tsx`, `page.tsx`, `not-found.tsx`, `globals.css`, `luminary.css`, `manifest.ts`, `robots.ts`, `sitemap.ts`, `opengraph-image.tsx`
- `icon.svg`, `favicon.ico`, `apple-icon.png`
- `card/[slug]/page.tsx`, `generate-template/page.tsx` + `preview/page.tsx`
- `rankings/page.tsx`, `schedule/page.tsx`, `proposal/[id]/page.tsx`
- `admin/dashboard/page.tsx`
- All `src/app/api/*` routes (purge — rebuilt as SvelteKit server endpoints in Phase 2)

**`src/components/` (React components — purge all, rebuild as Svelte components)**
- `section.tsx`, `site-header.tsx`, `site-footer.tsx`, `site-link.tsx`, `button-link.tsx`
- `hero.tsx`, `cta.tsx`, `features.tsx`, `feature-visuals.tsx`, `steps.tsx`, `step-visuals.tsx`
- `faq.tsx`, `faq-accordion.tsx`, `pricing.tsx`, `testimonials.tsx`
- `agents.tsx`, `agent-session.tsx`, `app-starter.tsx`
- `template-link.tsx`, `source-link.tsx`, `logo.tsx`, `icon-point.tsx`, `icons.tsx`
- `eyebrow.tsx`, `mono.tsx`, `motion-toggle.tsx`, `theme-provider.tsx`, `theme-toggle.tsx`
- `stack.tsx`, `mockup.tsx`, `hero-logos.tsx`
- `mobile-nav.tsx`, `mobile-nav-sheet.tsx`
- `ui/` (shadcn React primitives — purge; replaced by Svelte primitives)
- `luminary/*` (Consulting, FAQ, Features, Footer, Hero, Integrations, LuminaryClient, Navigation, Pricing, Testimonials)
- `chat-widget.tsx` — calls `/api/chat` (purge; rebuilt in Phase 2 against new API)
- `scheduling/CalComEmbed.tsx` — Cal.com integration (purge per C3: native scheduling, no Cal.com)
- `rankings/LeadCaptureForm.tsx`, `ResultsDisplay.tsx`, `SearchForm.tsx` — backend-dependent
- `template-generator.tsx` — backend-dependent
- Tests: `button-link.test.tsx`, `copy-command.test.tsx`, `home-link.test.tsx`, `json-ld.test.tsx`, `site-link.test.tsx`

**`src/hooks/`**
- `use-toggle-theme.ts` — rebuilt as Svelte store/action

### 5.3 PURGE — delete entirely (backend, data layer, BMAD, legacy integrations)

**Libs — data layer & business logic (purge per C1/C2)**
- `src/lib/db.ts` (better-sqlite3, dev.db)
- `src/lib/leads.ts`, `enrichment.ts`, `nurture.ts`, `services.ts`, `stripe.ts`, `notifications.ts`, `proposals.ts`, `card-generator.ts`, `admin-metrics.ts`, `snapshots.ts`
- `src/lib/audit-queue.ts` (fake audit queue — discard per plan.md §8)
- `src/lib/audit/*` (competitive, crawler, engine, local, onpage, technical, types)
- `src/lib/report/*` (renderer + templates)
- `src/lib/headers.ts`, `metadata.ts`, `og.tsx` — Next.js-specific; rebuilt for SvelteKit

**Data layer**
- `prisma/schema.prisma` (purge per plan.md §8; replaced by Drizzle in Phase 0)
- `dev.db`, `dev.db-shm`, `dev.db-wal` (purge per plan.md §8: `dev.db` committed to git — discard)

**BMAD (purge per C4 / plan.md §8)**
- `_bmad/` (config, custom, method, render, scripts)
- `_bmad-output/` (all plans, epics, tickets, initiative docs)

**Deploy / infra configs (purge — replaced by Phase 0 infra)**
- `docker-compose.yml`, `Dockerfile`, `.dockerignore`
- `netlify.toml`
- `vercel.json` (review: keep if Vercel deploy target remains; otherwise purge)

**Old embed assets (purge — replaced by Phase 7 embedding runtime)**
- `public/chat-embed.js`
- `public/template-generator-embed.js`
- `docs/chatbot-embed.md`

**Lockfiles / stray (purge)**
- `bun.lock` (repo is pnpm-only per C6)

**Old plan artifacts (purge — superseded)**
- `plan.md` (superseded by this document + plan-marketing.md)
- `plan-marketing.md` (kept as the vision source of truth; do NOT purge)

> `plan-marketing.md` is **kept** (untracked, the vision source of truth). `plan.md` is **purged** from the repo (its decisions are absorbed here).

---

## 6. Git operations for the purge

Run from the linked worktree on branch `purge-rebuild`.

### 6.1 Pre-edit check (mandatory before any file modification)

Per aidevops runtime rules and `workflows/pre-edit.md`, run `pre-edit-check.sh` before modifying files. Work happens in a linked worktree under `~/Git/_worktrees/`, never in canonical `main`/`master` directly.

### 6.2 Delete purged files

```bash
# Purge Next.js app router + API routes
git rm -r src/app src/app/api src/app/admin

# Purge React components
git rm -r src/components

# Purge hooks
git rm -r src/hooks

# Purge backend libs
git rm -r src/lib/audit src/lib/report
git rm src/lib/db.ts src/lib/leads.ts src/lib/enrichment.ts src/lib/nurture.ts
git rm src/lib/services.ts src/lib/stripe.ts src/lib/notifications.ts
git rm src/lib/proposals.ts src/lib/card-generator.ts src/lib/admin-metrics.ts src/lib/snapshots.ts src/lib/audit-queue.ts
git rm src/lib/headers.ts src/lib/metadata.ts src/lib/og.tsx

# Purge data layer
git rm -r prisma/
git rm dev.db dev.db-shm dev.db-wal

# Purge BMAD
git rm -r _bmad _bmad-output

# Purge deploy/infra configs
git rm docker-compose.yml Dockerfile .dockerignore netlify.toml vercel.json

# Purge old embed assets
git rm public/chat-embed.js public/template-generator-embed.js docs/chatbot-embed.md

# Purge stray lockfile
git rm bun.lock

# Purge superseded plan artifact
git rm plan.md
```

### 6.3 Keep tracking for untracked purged files

`plan-marketing.md` is untracked — **keep it** (vision source of truth). `dev.db-shm`/`dev.db-wal` may be untracked; delete them from the working tree without `git rm` if not tracked.

### 6.4 Commit the purge

```bash
git add -A
git commit -m "chore: purge Next.js backend, data layer, BMAD, and legacy integrations

Completely purge the repo per PURGE_AND_REBUILD_PLAN.md, following
plan-marketing.md as the single source of truth. Replaces Next.js with
Svelte/SvelteKit. Keeps only copy/content, design tokens, brand assets,
and site config. Removes all API routes, backend libs, prisma schema,
dev.db, BMAD docs, Cal.com integration, docker/netlify/vercel configs,
old embed assets, and superseded plan.md.

Nothing is rebuilt yet; the copy, tokens, and brand assets are intact
and ready for the SvelteKit greenfield rebuild in Phases 0-4."
```

> Use `chore:` prefix (Conventional Commits, CLAUDE.md §Constraints). Never `--no-verify`.

### 6.5 Push and sync remote

```bash
git push origin purge-rebuild
```

Remote also has stale branches (`feat/template-generator`, `fix/chatbot-panel`, `kaos-chatbot`, `plan`) — consider deleting them after the purge is merged, since they contain purged legacy code.

---

## 7. Build sequence (rebuild) — from plan-marketing.md §4 & plan.md §9

### Phase 0 — Core infra (SvelteKit)
- SvelteKit app scaffold (adapter-auto or static), TypeScript strict, Tailwind
- PostgreSQL + Drizzle ORM + checked-in migrations (one source of truth, no in-memory state)
- Auth: Better Auth (users, sessions, accounts, magic links)
- Orgs + members + roles (tenancy)
- Jobs: Postgres-backed durable queue + workers (no fake sleeps)
- Plugin contract (manifest, data model, API endpoints, widget, jobs, event hooks)
- Design tokens (carried over from kept `theme-tokens.ts` + `globals.css`)
- Embed runtime scaffold
- `dev.db` must NOT be committed to git

### Phase 1 — Identity + tenancy + flywheel data model
- `identity` domain: users, sessions, accounts, orgs, members, invitations, roles
- `flywheel` domain: leads, enrichment_events, audits, reports, proposals, clients, snapshots, nurture_jobs, metrics, alerts
- Drizzle migrations checked in

### Phase 2 — API framework + one reference product end-to-end
- Versioned, documented, authenticated API (SvelteKit server endpoints) — the crown jewel
- Reference product: AI Chatbot (OmniRoute-brained, tools: `book_appointment`, `capture_lead`, `escalate`, `show_case_study`)
- Streaming + tool-calling via OmniRoute `/v1/chat/completions`
- Rebuilt chat widget (Svelte) calling the new API

### Phase 3 — Remaining products
- Native Scheduling / Booking (in-house, no Cal.com)
- Site Template Generator (URL → scrape → demo; demo in user profile; source code paywalled)
- Deep SEO Audit (free teaser → paywalled PDF via pdfkit)
- Each product = plugin behind the uniform contract

### Phase 4 — Billing + white-label + API hardening + docs
- Billing: separate SKU per product; subscription recommended
- White-label: org-level branding/theme
- API hardening, documentation

---

## 8. Open items (from plan-marketing.md §5 & plan.md §10)

- [ ] Verify OmniRoute tool-calling + streaming on the live instance before building the chatbot
- [ ] Confirm billing cadence (subscription vs one-time per SKU)
- [ ] Confirm ORM (Drizzle vs Prisma fallback)
- [ ] Git cleanup: keep UI + plan-marketing.md + this plan; sync local + remote
- [ ] Push `plan-marketing.md` and this plan to remote as the single source of truth
- [ ] Rewrite CLAUDE.md for SvelteKit (remove Next.js constraints)
- [ ] Reimplement all React/Next.js UI components as Svelte components

---

## 9. Definition of done (purge phase)

The purge is complete when:

1. All files in §5.3 are removed from git and the working tree.
2. All Next.js/React UI files in §5.2 are removed (to be rebuilt as Svelte in Phases 0-4).
3. `git status` shows only kept files (§5.1) + `plan-marketing.md` + `PURGE_AND_REBUILD_PLAN.md`.
4. `plan.md` is removed from the repo (superseded).
5. The purge commit is pushed to `origin/purge-rebuild`.
6. `plan-marketing.md` and `PURGE_AND_REBUILD_PLAN.md` are committed as the single source of truth.

> The rebuild (Phases 0–4) is a separate effort begun only after the purge is complete and this plan is approved. Nothing is built until this plan is approved (C5).
