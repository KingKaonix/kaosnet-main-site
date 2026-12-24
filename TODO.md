# TODO: Portable Chatbot

## API route (server-side OpenAI proxy)
- [x] src/app/api/chat/route.ts — POST handler, OPENAI_API_KEY server-side, gpt-4o-mini

## React component (Next.js / any React site)
- [x] src/components/chat-widget.tsx — client component, sheet-based, Open button + message list + input
- [x] Integrated into src/app/layout.tsx

## Standalone embed script (any HTML site)
- [x] public/chat-embed.js — standalone vanilla JS embed script, configurable API endpoint
- [x] docs/chatbot-embed.md — how to embed on any site

## Verification
- [x] pnpm typecheck — chat files type-clean (2 pre-existing errors in untouched files)
- [x] pnpm build — /api/chat route built, component bundled
- [x] Manual smoke test — /api/chat returns 400 validation, 500 key-gating (worktree lacks key), endpoint compiled live
- [x] Commit — a2d82c6 on kaos-chatbot branch
