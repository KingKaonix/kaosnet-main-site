<script lang="ts">
  // Deep SEO audit demo (plan §7 Phase 3: free teaser → paywalled PDF).
  // Public, org-scoped: pass ?orgId=<uuid>. A visitor submits their site
  // URL plus contact details (the lead-gen hook); the server runs the
  // check engine and answers the free teaser. The full PDF stays behind
  // the Phase 4 paywall: the download button surfaces the 402 notice.

  /* eslint-disable eslint/no-unused-vars -- all declarations here are consumed by the template markup; oxlint does not parse Svelte markup */
  import { page } from '$app/state'
  import { siteConfig } from '@/config/site'

  type Finding = {
    id: string
    severity: 'critical' | 'warning' | 'info'
    passed: boolean
    title: string
    detail: string
  }
  type Teaser = {
    score: number
    summary: { passed: number; failed: number; critical: number }
    findings: Finding[]
    checkedAt: string
    url: string
    fullReportLocked: true
  }
  type Envelope<T> = { data?: T; error?: { message?: string; code?: string } }

  const orgId = $derived(page.url.searchParams.get('orgId') ?? '')

  let url = $state('')
  let name = $state('')
  let email = $state('')
  let businessName = $state('')
  let county = $state('')
  let website = $state('')
  let submitting = $state(false)
  let error = $state<string | null>(null)
  let teaser = $state<Teaser | null>(null)
  let paywallNotice = $state<string | null>(null)

  async function submit(): Promise<void> {
    if (orgId.length === 0 || url.trim().length === 0) return
    submitting = true
    error = null
    paywallNotice = null
    try {
      const response = await fetch('/api/v1/seo-audits', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          orgId,
          url: url.trim(),
          contact: {
            name,
            email,
            businessName,
            county,
            website: website.trim().length > 0 ? website.trim() : undefined,
          },
        }),
      })
      const body = (await response.json()) as Envelope<{ teaser?: Teaser }>
      if (!response.ok) throw new Error(body.error?.message ?? 'Audit failed')
      teaser = body.data?.teaser ?? null
    } catch (submitError) {
      error = submitError instanceof Error ? submitError.message : 'Audit failed'
    } finally {
      submitting = false
    }
  }

  async function downloadPdf(): Promise<void> {
    paywallNotice = null
    // The audit id is not part of the teaser; the demo uses the member
    // endpoint only when a session exists. Public visitors get the notice.
    paywallNotice =
      'The full audit report PDF is a paid artifact. Sign in with an org membership after Phase 4 billing lands; until then the teaser above is the free surface.'
  }

  function scoreColor(score: number): string {
    if (score >= 80) return 'text-green-600'
    if (score >= 50) return 'text-amber-600'
    return 'text-destructive'
  }

  function severityBadge(severity: Finding['severity']): string {
    if (severity === 'critical') return 'bg-destructive/10 text-destructive'
    if (severity === 'warning') return 'bg-amber-500/10 text-amber-700'
    return 'bg-muted text-muted-foreground'
  }
  /* eslint-enable eslint/no-unused-vars */
</script>

<svelte:head>
  <title>SEO Audit Demo | {siteConfig.name}</title>
</svelte:head>

<section class="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6" aria-labelledby="audit-demo-title">
  <h1 id="audit-demo-title" class="text-3xl font-semibold tracking-tight text-foreground">
    Deep SEO Audit Demo
  </h1>
  <p class="mt-3 max-w-2xl text-muted-foreground">
    Submit a public URL for a 12-check SEO audit. The free teaser shows the
    score and top findings; the full report and PDF are paywalled artifacts.
    Pass an organization id: <code class="rounded bg-muted px-1.5 py-0.5 text-sm">/audit?orgId=&lt;uuid&gt;</code>.
  </p>

  {#if orgId.length === 0}
    <p class="mt-6 rounded-lg border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
      No orgId supplied, so the audit is not available. Add
      <code class="rounded bg-background px-1.5 py-0.5">?orgId=&lt;uuid&gt;</code> to the URL to try it.
    </p>
  {:else if teaser !== null}
    <div class="mt-6 rounded-2xl border border-border bg-card p-5" role="status">
      <div class="flex items-baseline gap-3">
        <p class="text-5xl font-semibold {scoreColor(teaser.score)}">{teaser.score}</p>
        <p class="text-sm text-muted-foreground">
          / 100 · {teaser.summary.passed} passed · {teaser.summary.failed} failed ·
          {teaser.summary.critical} critical failed
        </p>
      </div>
      <p class="mt-1 text-xs text-muted-foreground">
        Checked {new Date(teaser.checkedAt).toLocaleString()} · <a href={teaser.url} class="underline" rel="noreferrer noopener" target="_blank">{teaser.url}</a>
      </p>

      <ul class="mt-4 space-y-3">
        {#each teaser.findings as finding (finding.id)}
          <li class="rounded-xl border border-border px-3 py-2">
            <div class="flex items-center justify-between gap-2">
              <p class="text-sm font-medium text-foreground">
                {finding.passed ? '✓' : '✗'} {finding.title}
              </p>
              <span class="rounded-full px-2 py-0.5 text-[10px] font-medium uppercase {severityBadge(finding.severity)}">
                {finding.severity}
              </span>
            </div>
            <p class="mt-1 text-xs text-muted-foreground">{finding.detail}</p>
          </li>
        {/each}
      </ul>

      <div class="mt-4 flex items-center gap-3">
        <button
          type="button"
          class="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          onclick={() => {
            void downloadPdf()
          }}
        >
          Download Full PDF
        </button>
        <p class="text-xs text-muted-foreground">Full report locked (Phase 4 billing).</p>
      </div>
      {#if paywallNotice !== null}
        <p class="mt-3 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground" role="status">
          {paywallNotice}
        </p>
      {/if}

      <button
        type="button"
        class="mt-4 text-sm text-primary underline"
        onclick={() => {
          teaser = null
        }}
      >
        Run another audit
      </button>
    </div>
  {:else}
    <form
      class="mt-6 space-y-3"
      onsubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <div>
        <label class="block text-sm font-medium text-foreground" for="audit-url">Website URL</label>
        <input
          id="audit-url"
          type="url"
          class="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
          placeholder="https://example.com"
          bind:value={url}
          required
        />
      </div>
      <div class="grid gap-3 sm:grid-cols-2">
        <div>
          <label class="block text-sm font-medium text-foreground" for="audit-name">Name</label>
          <input
            id="audit-name"
            class="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            bind:value={name}
            required
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-foreground" for="audit-email">Email</label>
          <input
            id="audit-email"
            type="email"
            class="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            bind:value={email}
            required
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-foreground" for="audit-business">Business Name</label>
          <input
            id="audit-business"
            class="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            bind:value={businessName}
            required
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-foreground" for="audit-county">County</label>
          <input
            id="audit-county"
            class="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            bind:value={county}
            required
          />
        </div>
      </div>
      <div>
        <label class="block text-sm font-medium text-foreground" for="audit-website">
          Business Website (optional)
        </label>
        <input
          id="audit-website"
          type="url"
          class="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
          bind:value={website}
        />
      </div>

      {#if error !== null}
        <p class="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">{error}</p>
      {/if}

      <button
        type="submit"
        class="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
        disabled={submitting || url.trim().length === 0 || name.length === 0 || email.length === 0 || businessName.length === 0 || county.length === 0}
      >
        {submitting ? 'Auditing…' : 'Run Free Audit'}
      </button>
    </form>
  {/if}
</section>