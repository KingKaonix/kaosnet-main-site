<script lang="ts">
  // Demo/verification surface for the rebuilt chat widget (plan §7 Phase 2).
  // Mounts ChatWidget for the org named in ?orgId=<uuid>; without it the page
  // explains what the widget needs. The org id is the same value the embed
  // config carries (src/lib/embed/runtime.ts EmbedConfig.orgId).

  /* eslint-disable eslint/no-unused-vars -- consumed in template markup; oxlint does not parse Svelte markup */
  import { page } from '$app/state'
  import ChatWidget from '@/lib/chatbot/chat-widget.svelte'
  import { siteConfig } from '@/config/site'

  const orgId = $derived(page.url.searchParams.get('orgId') ?? '')
  /* eslint-enable eslint/no-unused-vars */
</script>

<svelte:head>
  <title>Chat demo | {siteConfig.name}</title>
</svelte:head>

<section class="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6" aria-labelledby="chat-demo-title">
  <h1 id="chat-demo-title" class="text-3xl font-semibold tracking-tight text-foreground">
    AI Chatbot Demo
  </h1>
  <p class="mt-3 max-w-2xl text-muted-foreground">
    This page mounts the rebuilt Svelte chat widget against the versioned
    <code class="rounded bg-muted px-1.5 py-0.5 text-sm">/api/v1/chat</code>
    endpoint. Pass an organization id to point it at a live org:
    <code class="rounded bg-muted px-1.5 py-0.5 text-sm">/chat?orgId=&lt;uuid&gt;</code>.
  </p>

  {#if orgId.length > 0}
    <p class="mt-6 text-sm text-muted-foreground">
      Widget mounted for org <code class="rounded bg-muted px-1.5 py-0.5">{orgId}</code>.
      Use the button in the bottom-right corner to open the chat.
    </p>
    <ChatWidget {orgId} title={`${siteConfig.name} Assistant`} />
  {:else}
    <p class="mt-6 rounded-lg border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
      No <code class="rounded bg-background px-1.5 py-0.5">orgId</code> supplied, so the widget
      is not mounted. Add <code class="rounded bg-background px-1.5 py-0.5">?orgId=&lt;uuid&gt;</code>
      to the URL to try it.
    </p>
  {/if}
</section>