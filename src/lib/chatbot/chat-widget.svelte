<script lang="ts">
  // Rebuilt chat widget (plan §7 Phase 2): the Svelte replacement for the
  // legacy React chat-widget.tsx. Talks to POST /api/v1/chat and consumes its
  // SSE stream (delta / tool / done / error frames). The visitor id persists
  // in localStorage so a returning visitor resumes their conversation
  // server-side; the model key never reaches the browser.

  import { browser } from '$app/env'
  import { feedSseBuffer } from '@/lib/api/sse'
  import type { SseFrame } from '@/lib/api/sse'

  const VISITOR_STORAGE_KEY = 'kaosnet.chat.visitorId'

  /* eslint-disable eslint/no-unused-vars -- consumed in template markup; oxlint does not parse Svelte markup */
  let {
    orgId,
    title = 'Chat',
    apiBase = '/api/v1',
  }: {
    orgId: string
    title?: string
    apiBase?: string
  } = $props()
  /* eslint-enable eslint/no-unused-vars */

  type WidgetMessage = { role: 'user' | 'assistant'; content: string }

  let messages = $state<WidgetMessage[]>([])
  let input = $state('')
  let open = $state(false)
  let streaming = $state(false)
  let conversationId = $state<string | undefined>(undefined)
  let visitorId = $state('')
  /* eslint-disable-next-line eslint/no-unused-vars -- consumed in template markup; oxlint does not parse Svelte markup */
  let errorMessage = $state<string | null>(null)
  /* eslint-disable-next-line eslint/no-unused-vars -- consumed in template markup; oxlint does not parse Svelte markup */
  let toolStatus = $state<string | null>(null)
  let scrollBox = $state<HTMLElement | null>(null)
  let inputBox = $state<HTMLTextAreaElement | null>(null)

  /* eslint-disable-next-line eslint/no-unused-vars -- consumed in template markup; oxlint does not parse Svelte markup */
  const canSend = $derived(input.trim().length > 0 && !streaming && visitorId.length > 0)

  // Persistent visitor identity. Browser-only: SSR/prerender renders the
  // shell; the id appears once the widget mounts in a real browser.
  $effect(() => {
    if (!browser) return
    const existing = localStorage.getItem(VISITOR_STORAGE_KEY)
    if (existing !== null && existing.length > 0) {
      visitorId = existing
      return
    }
    const generated = crypto.randomUUID()
    localStorage.setItem(VISITOR_STORAGE_KEY, generated)
    visitorId = generated
  })

  // Keep the newest message in view as the stream fills it.
  $effect(() => {
    void messages
    scrollBox?.scrollTo({ top: scrollBox.scrollHeight })
  })

  $effect(() => {
    if (open) inputBox?.focus()
  })

  function handleFrame(frame: SseFrame, assistantIndex: number): void {
    let parsed: Record<string, unknown>
    try {
      parsed = JSON.parse(frame.data) as Record<string, unknown>
    } catch {
      return
    }
    if (frame.event === 'delta') {
      const text = parsed.text
      if (typeof text === 'string') {
        messages[assistantIndex].content += text
      }
    } else if (frame.event === 'tool') {
      toolStatus = typeof parsed.name === 'string' ? parsed.name : null
    } else if (frame.event === 'done') {
      if (typeof parsed.conversationId === 'string') {
        conversationId = parsed.conversationId
      }
      toolStatus = null
    } else if (frame.event === 'error') {
      errorMessage =
        typeof parsed.message === 'string' ? parsed.message : 'Chat failed'
    }
  }

  async function send(): Promise<void> {
    const text = input.trim()
    if (text.length === 0 || streaming || visitorId.length === 0) return
    input = ''
    errorMessage = null
    messages = [...messages, { role: 'user', content: text }, { role: 'assistant', content: '' }]
    const assistantIndex = messages.length - 1
    streaming = true
    toolStatus = null

    try {
      const response = await fetch(`${apiBase}/chat`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ orgId, visitorId, message: text, conversationId }),
      })
      if (!response.ok || response.body === null) {
        let detail = `Chat request failed (${response.status})`
        try {
          const parsed = (await response.json()) as { error?: { message?: string } }
          if (typeof parsed.error?.message === 'string') detail = parsed.error.message
        } catch {
          // Non-JSON failure body; keep the status detail.
        }
        throw new Error(detail)
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        // eslint-disable-next-line eslint/no-await-in-loop -- frames must be read and rendered in stream order
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const parsed = feedSseBuffer(buffer)
        buffer = parsed.rest
        for (const frame of parsed.frames) {
          handleFrame(frame, assistantIndex)
        }
      }
    } catch (error) {
      errorMessage = error instanceof Error ? error.message : 'Chat failed'
    } finally {
      streaming = false
      toolStatus = null
    }
  }

  /* eslint-disable-next-line eslint/no-unused-vars -- bound in template markup; oxlint does not parse Svelte markup */
  function onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void send()
    }
  }
</script>

<!-- Floating trigger -->
<button
  type="button"
  class="fixed right-4 bottom-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
  aria-expanded={open}
  aria-controls="chat-widget-panel"
  aria-label={open ? 'Close Chat' : 'Open Chat'}
  onclick={() => {
    open = !open
  }}
>
  {#if open}
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
  {:else}
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /></svg>
  {/if}
</button>

<!-- Panel -->
{#if open}
  <section
    id="chat-widget-panel"
    aria-label={title}
    class="fixed right-4 bottom-24 z-50 flex max-h-[70vh] w-[calc(100vw-2rem)] max-w-96 flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
  >
    <header class="flex items-center justify-between border-b border-border bg-muted px-4 py-3">
      <h2 class="text-sm font-semibold text-foreground">{title}</h2>
      <button
        type="button"
        class="rounded-md p-1 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        aria-label="Close Chat"
        onclick={() => {
          open = false
        }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
      </button>
    </header>

    <div bind:this={scrollBox} class="flex-1 space-y-3 overflow-y-auto px-4 py-3">
      {#if messages.length === 0}
        <p class="text-sm text-muted-foreground">
          Ask anything about our services. The assistant can take a message,
          book a call, or show what it has done for other teams.
        </p>
      {/if}
      {#each messages as message, index (index)}
        <div
          class="max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap {message.role ===
          'user'
            ? 'ml-auto bg-primary text-primary-foreground'
            : 'bg-muted text-foreground'}"
        >
          {message.content}
          {#if message.role === 'assistant' && message.content.length === 0 && streaming && index === messages.length - 1}
            <span class="text-muted-foreground" aria-label="Assistant is typing">…</span>
          {/if}
        </div>
      {/each}
      {#if toolStatus !== null}
        <p class="text-xs text-muted-foreground" role="status">Using {toolStatus}…</p>
      {/if}
      {#if errorMessage !== null}
        <p class="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
          {errorMessage}
        </p>
      {/if}
    </div>

    <form
      class="flex items-end gap-2 border-t border-border px-3 py-2"
      onsubmit={(event) => {
        event.preventDefault()
        void send()
      }}
    >
      <label class="sr-only" for="chat-widget-input">Message</label>
      <textarea
        id="chat-widget-input"
        bind:this={inputBox}
        bind:value={input}
        rows="1"
        placeholder="Write a message…"
        class="max-h-32 min-h-9 flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        onkeydown={onKeydown}
      ></textarea>
      <button
        type="submit"
        class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
        aria-label="Send Message"
        disabled={!canSend}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z" /><path d="m21.854 2.147-10.94 10.939" /></svg>
      </button>
    </form>
  </section>
{/if}