<script lang="ts">
  // Booking demo for the native scheduling plugin (plan §7 Phase 3).
  // Public, org-scoped: pass ?orgId=<uuid>. Loads the org catalog from
  // /api/v1/scheduling/catalog, picks a service and an open slot, then posts
  // the request to /api/v1/scheduling/bookings — the same endpoints an embed
  // would call.

  /* eslint-disable eslint/no-unused-vars -- all declarations here are consumed by the template markup; oxlint does not parse Svelte markup */
  import { page } from '$app/state'
  import { siteConfig } from '@/config/site'

  type CatalogService = {
    id: string
    name: string
    description: string | null
    durationMinutes: number
  }
  type Slot = { start: string; end: string }

  const orgId = $derived(page.url.searchParams.get('orgId') ?? '')

  let services = $state<CatalogService[]>([])
  let selectedServiceId = $state('')
  let slots = $state<Slot[]>([])
  let selectedSlot = $state('')
  let visitorName = $state('')
  let visitorEmail = $state('')
  let visitorPhone = $state('')
  let notes = $state('')
  let loading = $state(false)
  let submitting = $state(false)
  let error = $state<string | null>(null)
  let confirmed = $state<{ startsAt: string } | null>(null)

  $effect(() => {
    const id = orgId
    if (id.length === 0) return
    void loadCatalog(id)
  })

  async function loadCatalog(id: string): Promise<void> {
    loading = true
    error = null
    try {
      const response = await fetch(`/api/v1/scheduling/catalog?orgId=${encodeURIComponent(id)}`)
      const body = (await response.json()) as {
        data?: { services?: CatalogService[] }
        error?: { message?: string }
      }
      if (!response.ok) throw new Error(body.error?.message ?? 'Catalog unavailable')
      services = body.data?.services ?? []
    } catch (loadError) {
      error = loadError instanceof Error ? loadError.message : 'Catalog unavailable'
    } finally {
      loading = false
    }
  }

  $effect(() => {
    const id = orgId
    const serviceId = selectedServiceId
    if (id.length === 0 || serviceId.length === 0) return
    void loadSlots(id, serviceId)
  })

  async function loadSlots(id: string, serviceId: string): Promise<void> {
    slots = []
    selectedSlot = ''
    try {
      const url = `/api/v1/scheduling/slots?orgId=${encodeURIComponent(id)}&serviceId=${encodeURIComponent(serviceId)}`
      const response = await fetch(url)
      const body = (await response.json()) as { data?: { slots?: Slot[] }; error?: { message?: string } }
      if (!response.ok) throw new Error(body.error?.message ?? 'Slots unavailable')
      slots = body.data?.slots ?? []
    } catch (slotError) {
      error = slotError instanceof Error ? slotError.message : 'Slots unavailable'
    }
  }

  async function submit(): Promise<void> {
    if (orgId.length === 0 || selectedServiceId.length === 0 || selectedSlot.length === 0) return
    submitting = true
    error = null
    try {
      const response = await fetch('/api/v1/scheduling/bookings', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          orgId,
          serviceId: selectedServiceId,
          visitorName,
          visitorEmail,
          visitorPhone: visitorPhone.length > 0 ? visitorPhone : undefined,
          scheduledAt: selectedSlot,
          notes: notes.length > 0 ? notes : undefined,
        }),
      })
      const body = (await response.json()) as { data?: { startsAt?: string }; error?: { message?: string } }
      if (!response.ok) throw new Error(body.error?.message ?? 'Booking failed')
      confirmed = { startsAt: body.data?.startsAt ?? selectedSlot }
    } catch (submitError) {
      error = submitError instanceof Error ? submitError.message : 'Booking failed'
    } finally {
      submitting = false
    }
  }

  function formatSlot(slot: Slot): string {
    const start = new Date(slot.start)
    return start.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'UTC',
    })
  }
  /* eslint-enable eslint/no-unused-vars */
</script>

<svelte:head>
  <title>Booking Demo | {siteConfig.name}</title>
</svelte:head>

<section class="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6" aria-labelledby="book-demo-title">
  <h1 id="book-demo-title" class="text-3xl font-semibold tracking-tight text-foreground">
    Native Booking Demo
  </h1>
  <p class="mt-3 max-w-2xl text-muted-foreground">
    The scheduling plugin's public endpoints: catalog, open slots (UTC) and booking requests.
    Pass an organization id: <code class="rounded bg-muted px-1.5 py-0.5 text-sm">/book?orgId=&lt;uuid&gt;</code>.
  </p>

  {#if orgId.length === 0}
    <p class="mt-6 rounded-lg border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
      No orgId supplied, so the catalog is not loaded. Add
      <code class="rounded bg-background px-1.5 py-0.5">?orgId=&lt;uuid&gt;</code> to the URL to try it.
    </p>
  {:else if confirmed !== null}
    <div class="mt-6 rounded-lg border border-border bg-muted px-4 py-4 text-sm" role="status">
      <p class="font-medium text-foreground">Booking request received.</p>
      <p class="mt-1 text-muted-foreground">
        Requested for {new Date(confirmed.startsAt).toUTCString()}. The team will confirm shortly.
      </p>
    </div>
  {:else}
    {#if loading}
      <p class="mt-6 text-sm text-muted-foreground">Loading catalog…</p>
    {:else if services.length === 0}
      <p class="mt-6 rounded-lg border border-border bg-muted px-4 py-3 text-sm text-muted-foreground">
        This org has no active services yet.
      </p>
    {:else}
      <form
        class="mt-6 space-y-4"
        onsubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <div>
          <label class="block text-sm font-medium text-foreground" for="book-service">Service</label>
          <select
            id="book-service"
            class="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            bind:value={selectedServiceId}
          >
            <option value="">Choose a service…</option>
            {#each services as service (service.id)}
              <option value={service.id}>{service.name} ({service.durationMinutes} min)</option>
            {/each}
          </select>
        </div>

        {#if selectedServiceId.length > 0}
          <div>
            <span class="block text-sm font-medium text-foreground">Open slots (next 14 days, UTC)</span>
            {#if slots.length === 0}
              <p class="mt-1 text-sm text-muted-foreground">No open slots. The team may need to add availability.</p>
            {:else}
              <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {#each slots as slot (slot.start)}
                  <button
                    type="button"
                    class="rounded-xl border px-3 py-2 text-xs {selectedSlot === slot.start
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background hover:bg-muted'}"
                    onclick={() => {
                      selectedSlot = slot.start
                    }}
                  >
                    {formatSlot(slot)}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        {/if}

        {#if selectedSlot.length > 0}
          <div>
            <label class="block text-sm font-medium text-foreground" for="book-name">Name</label>
            <input
              id="book-name"
              class="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              bind:value={visitorName}
              required
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-foreground" for="book-email">Email</label>
            <input
              id="book-email"
              type="email"
              class="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              bind:value={visitorEmail}
              required
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-foreground" for="book-phone">Phone (optional)</label>
            <input
              id="book-phone"
              class="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              bind:value={visitorPhone}
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-foreground" for="book-notes">Notes (optional)</label>
            <textarea
              id="book-notes"
              class="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
              rows="2"
              bind:value={notes}
            ></textarea>
          </div>
        {/if}

        {#if error !== null}
          <p class="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">{error}</p>
        {/if}

        <button
          type="submit"
          class="rounded-xl bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          disabled={submitting || selectedSlot.length === 0 || visitorName.length === 0 || visitorEmail.length === 0}
        >
          {submitting ? 'Requesting…' : 'Request Booking'}
        </button>
      </form>
    {/if}
  {/if}
</section>