<script lang="ts">
  // Site template generator demo (plan §7 Phase 3: URL → scrape → demo;
  // demo lives in the member profile area). Member-side: needs a signed-in
  // session with org membership. Scraping runs server-side behind the SSRF
  // guard (src/lib/plugins/template-generator/scraper.ts); the stored
  // preview tokens render as the customer's site preview below. The
  // "View source" button calls the paywalled endpoint and shows the 402
  // paywall notice until Phase 4 billing lands.

  /* eslint-disable eslint/no-unused-vars -- all declarations here are consumed by the template markup; oxlint does not parse Svelte markup */
  import { siteConfig } from '@/config/site'

  type PreviewTokens = {
    hero: { title: string; description: string; cta: string }
    palette: { primary: string; secondary: string; accent: string; background: string; text: string }
    outline: Array<{ level: number; text: string }>
    source: { url: string; faviconUrl: string | null; ogImageUrl: string | null }
  }
  type Demo = {
    id: string
    sourceUrl: string
    status: string
    title: string | null
    preview: PreviewTokens | null
    error: string | null
    createdAt: string
  }
  type Envelope<T> = { data?: T; error?: { message?: string; code?: string } }

  let demos = $state<Demo[]>([])
  let url = $state('')
  let submitting = $state(false)
  let loading = $state(false)
  let error = $state<string | null>(null)
  let needsSignIn = $state(false)
  let paywallNotice = $state<string | null>(null)
  let expandedId = $state<string | null>(null)

  async function load(): Promise<void> {
    loading = true
    error = null
    try {
      const response = await fetch('/api/v1/templates')
      const body = (await response.json()) as Envelope<{ demos?: Demo[] }>
      if (response.status === 401) {
        needsSignIn = true
        return
      }
      if (!response.ok) throw new Error(body.error?.message ?? 'Could not load demos')
      demos = body.data?.demos ?? []
    } catch (loadError) {
      error = loadError instanceof Error ? loadError.message : 'Could not load demos'
    } finally {
      loading = false
    }
  }

  async function createDemo(): Promise<void> {
    if (url.trim().length === 0) return
    submitting = true
    error = null
    paywallNotice = null
    try {
      const response = await fetch('/api/v1/templates', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      })
      const body = (await response.json()) as Envelope<{ demo?: Demo }>
      if (response.status === 401) {
        needsSignIn = true
        return
      }
      if (!response.ok) throw new Error(body.error?.message ?? 'Scrape failed')
      url = ''
      await load()
    } catch (createError) {
      error = createError instanceof Error ? createError.message : 'Scrape failed'
    } finally {
      submitting = false
    }
  }

  async function showSource(demoId: string): Promise<void> {
    paywallNotice = null
    try {
      const response = await fetch(`/api/v1/templates/${encodeURIComponent(demoId)}/source`)
      const body = (await response.json()) as Envelope<unknown>
      if (response.status === 402) {
        paywallNotice =
          body.error?.message ??
          'The generated source code is a paid artifact. Billing arrives with Phase 4.'
        return
      }
      if (!response.ok) throw new Error(body.error?.message ?? 'Source unavailable')
      paywallNotice = 'Source available (Phase 4 billing path).'
    } catch (sourceError) {
      error = sourceError instanceof Error ? sourceError.message : 'Source unavailable'
    }
  }

  function paletteSwatches(preview: PreviewTokens | null): Array<{ name: string; value: string }> {
    if (preview === null) return []
    return [
      { name: 'Primary', value: preview.palette.primary },
      { name: 'Secondary', value: preview.palette.secondary },
      { name: 'Accent', value: preview.palette.accent },
    ]
  }

  void load()
  /* eslint-enable eslint/no-unused-vars */
</script>

<svelte:head>
  <title>Template Generator Demo | {siteConfig.name}</title>
</svelte:head>

<section class="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6" aria-labelledby="templates-demo-title">
  <h1 id="templates-demo-title" class="text-3xl font-semibold tracking-tight text-foreground">
    Site Template Generator Demo
  </h1>
  <p class="mt-3 max-w-2xl text-muted-foreground">
    Paste any public URL: the server scrapes it (SSRF-guarded, 2 MB cap, 15 s timeout),
    extracts its identity and builds a preview of what a template of that site would
    look like. Sign in first; the generated source code stays paywalled until billing.
  </p>

  {#if needsSignIn}
    <p class="mt-6 rounded-lg border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
      This demo is member-side. Sign in at
      <a href="/login" class="font-medium text-primary underline">/login</a>
      (with an organization membership) and reload this page.
    </p>
  {:else}
    <form
      class="mt-6 flex flex-col gap-2 sm:flex-row"
      onsubmit={(event) => {
        event.preventDefault()
        void createDemo()
      }}
    >
      <label class="sr-only" for="template-url">Source URL</label>
      <input
        id="template-url"
        type="url"
        placeholder="https://example.com"
        class="w-full flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm"
        bind:value={url}
        required
      />
      <button
        type="submit"
        class="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
        disabled={submitting || url.trim().length === 0}
      >
        {submitting ? 'Scraping…' : 'Generate Preview'}
      </button>
    </form>

    {#if error !== null}
      <p class="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">{error}</p>
    {/if}
    {#if paywallNotice !== null}
      <p class="mt-4 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground" role="status">
        {paywallNotice}
      </p>
    {/if}

    {#if loading}
      <p class="mt-6 text-sm text-muted-foreground">Loading demos…</p>
    {:else if demos.length === 0}
      <p class="mt-6 rounded-lg border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
        No demos yet. Generate one from a URL above.
      </p>
    {:else}
      <ul class="mt-6 space-y-4">
        {#each demos as demo (demo.id)}
          <li class="rounded-2xl border border-border bg-card p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p class="text-sm font-medium text-foreground">{demo.title ?? demo.sourceUrl}</p>
                <p class="text-xs text-muted-foreground">
                  <a href={demo.sourceUrl} class="underline" rel="noreferrer noopener" target="_blank">{demo.sourceUrl}</a>
                  · {demo.status} · {new Date(demo.createdAt).toLocaleString()}
                </p>
              </div>
              <div class="flex gap-2">
                <button
                  type="button"
                  class="rounded-xl border border-border px-3 py-1.5 text-xs hover:bg-muted"
                  onclick={() => {
                    expandedId = expandedId === demo.id ? null : demo.id
                  }}
                >
                  {expandedId === demo.id ? 'Hide Preview' : 'Show Preview'}
                </button>
                <button
                  type="button"
                  class="rounded-xl border border-border px-3 py-1.5 text-xs hover:bg-muted"
                  onclick={() => {
                    void showSource(demo.id)
                  }}
                >
                  View Source
                </button>
              </div>
            </div>

            {#if expandedId === demo.id && demo.preview !== null}
              {@const preview = demo.preview}
              <div
                class="mt-4 overflow-hidden rounded-xl border border-border"
                style="background: {preview.palette.background}; color: {preview.palette.text}"
              >
                <div class="px-5 py-8" style="background: {preview.palette.primary}; color: #ffffff">
                  <p class="text-xs uppercase tracking-wide opacity-80">
                    {new URL(preview.source.url).hostname.replace(/^www\./, '')}
                  </p>
                  <h2 class="mt-1 text-2xl font-semibold">{preview.hero.title}</h2>
                  <p class="mt-2 max-w-xl text-sm opacity-90">{preview.hero.description}</p>
                  <span
                    class="mt-4 inline-block rounded-lg px-3 py-1.5 text-xs font-medium"
                    style="background: {preview.palette.accent}; color: #ffffff"
                  >
                    {preview.hero.cta}
                  </span>
                </div>
                <div class="flex flex-wrap gap-2 px-5 py-3">
                  {#each paletteSwatches(preview) as swatch (swatch.name)}
                    <span class="flex items-center gap-1.5 text-xs">
                      <span
                        class="inline-block h-4 w-4 rounded border border-border"
                        style="background: {swatch.value}"
                      ></span>
                      {swatch.name} {swatch.value}
                    </span>
                  {/each}
                </div>
                {#if preview.outline.length > 0}
                  <div class="border-t border-border px-5 py-3">
                    <p class="text-xs font-medium uppercase tracking-wide opacity-70">Section outline</p>
                    <ul class="mt-1 space-y-0.5 text-sm">
                      {#each preview.outline as heading (heading.text + heading.level)}
                        <li style="padding-left: {(heading.level - 1) * 12}px">
                          H{heading.level}: {heading.text}
                        </li>
                      {/each}
                    </ul>
                  </div>
                {/if}
              </div>
            {:else if expandedId === demo.id}
              <p class="mt-4 text-sm text-muted-foreground">
                {demo.error ?? 'This demo has no preview tokens.'}
              </p>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  {/if}
</section>