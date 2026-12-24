# Kaos Digital Chatbot — Embed on Any Site

The chatbot is portable in two forms:

1. **React component** (`src/components/chat-widget.tsx`) — for Next.js / React sites.
2. **Standalone embed script** (`public/chat-embed.js`) — a single `<script>` tag for any HTML site.

Both are backed by the same server-side OpenAI API route (`src/app/api/chat/route.ts`), so the OpenAI key never reaches the browser.

## Option 1: Standalone embed (any HTML site)

Add one `<script>` tag near the end of `<body>`:

```html
<script
  src="https://your-site.com/chat-embed.js"
  data-chat-api-endpoint="https://your-site.com/api/chat"
  data-chat-site-name="Your Site Name"
  data-chat-position="bottom-right"
  async
  defer
></script>
```

### Attributes

| Attribute | Default | Description |
|---|---|---|
| `data-chat-api-endpoint` | `/api/chat` | Your chat API endpoint URL |
| `data-chat-site-name` | `this website` | Site name used in the system prompt |
| `data-chat-position` | `bottom-right` | Widget corner position |

### Programmatic config (before the script loads)

```html
<script>
window.KaosChatConfig = {
  apiEndpoint: 'https://your-site.com/api/chat',
  siteName: 'Your Site Name',
  position: 'bottom-right',
}
</script>
<script src="https://your-site.com/chat-embed.js" async defer></script>
```

### Requirements for your host site

The embed script posts to your chat API endpoint, which must:

- Accept `POST` with JSON body `{ messages, site }`
- Return JSON `{ reply }`
- Keep the OpenAI key server-side (never expose it to the browser)

The included Next.js API route at `/api/chat` does exactly this.

## Option 2: React component (Next.js / React)

```tsx
import { ChatWidget } from '@/components/chat-widget'

export default function Page() {
  return <ChatWidget />
}
```

Kaosnet renders it once in `src/app/layout.tsx`, so it appears on every page.

## Verification

Run the repo checks before deploying:

```
pnpm typecheck
pnpm build
```

Then smoke-test `/api/chat` with a POST of `{ "messages": [{ "role": "user", "content": "hello" }], "site": "Kaos Digital" }`.

## Server-side configuration

The chat API route reads three environment variables at runtime (never exposed to the browser):

| Variable | Default | Description |
|---|---|---|
| `OPENAI_API_KEY` | (required) | Your Omniroute / OpenAI-compatible API key |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | Base URL for the chat completions endpoint |
| `OPENAI_MODEL` | `gpt-4o-mini` | Model ID used for chat completions |

For Kaosnet on Omniroute, set these on your deployment environment:

```
OPENAI_API_KEY=<your Omniroute key>
OPENAI_BASE_URL=https://api.kaosnet.org/v1
OPENAI_MODEL=kaosnet
```

Never commit `OPENAI_API_KEY` to version control. It must stay server-side.
