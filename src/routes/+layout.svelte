<script lang="ts">
  import '@/app/globals.css'

  /* eslint-disable eslint/no-unused-vars -- consumed in template markup; oxlint 0.13 does not parse Svelte markup */
  import { siteConfig } from '@/config/site'
  import { footerNote } from '@/content/navigation'
  /* eslint-enable eslint/no-unused-vars */
  import { theme } from '@/lib/theme-store.svelte'

  /* eslint-disable-next-line eslint/no-unused-vars -- rendered via the render snippet in markup; oxlint does not parse it */
  let { children } = $props()

  $effect(() => {
    document.documentElement.classList.toggle('dark', theme.current === 'dark')
  })
</script>

<a
  href="#main"
  class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
>Skip To Content</a>

<header class="header-glass sticky top-0 z-40 border-b border-border bg-background">
  <div class="mx-auto flex h-16 w-full max-w-6xl items-center px-4 sm:px-6">
    <a href="/" class="text-lg font-semibold tracking-tight">{siteConfig.name}</a>
  </div>
</header>

<main id="main" class="min-h-dvh">{@render children()}</main>

<footer class="border-t border-border bg-muted">
  <div
    class="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 sm:px-6"
  >
    <p class="text-sm text-muted-foreground">{footerNote.credit}</p>
    <p class="text-sm text-muted-foreground">{footerNote.license}</p>
  </div>
</footer>