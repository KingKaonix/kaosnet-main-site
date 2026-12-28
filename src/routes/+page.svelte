<script lang="ts">
  /* eslint-disable eslint/no-unused-vars -- all imports are consumed in template markup; oxlint 0.13 does not parse Svelte markup */
  import { siteConfig } from '@/config/site'
  import { agents } from '@/content/agents'
  import { appStarter } from '@/content/app-starter'
  import { cta } from '@/content/cta'
  import { faq } from '@/content/faq'
  import { features } from '@/content/features'
  import { hero, stack } from '@/content/hero'
  import { integrations } from '@/content/integrations'
  import { pricing } from '@/content/pricing'
  import { steps } from '@/content/steps'
  import { testimonials } from '@/content/testimonials'
  /* eslint-enable eslint/no-unused-vars */
</script>

<svelte:head>
  <title>{siteConfig.title}</title>
</svelte:head>

<section class="mx-auto w-full max-w-6xl px-4 pt-20 pb-16 sm:px-6">
  <p class="text-sm font-medium text-muted-foreground">
    {hero.eyebrow.lead} {hero.eyebrow.emphasis}
  </p>
  <h1
    class="animate-rise motion-reduce:animate-none mt-3 text-4xl font-semibold tracking-tight sm:text-5xl"
  >
    {hero.title}
  </h1>
  <p class="mt-4 max-w-2xl text-lg text-muted-foreground">{hero.description}</p>
  <a
    href={hero.action.href}
    class="mt-8 inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
  >
    {hero.action.label}
  </a>
</section>

<section aria-labelledby="stack-caption" class="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
  <p id="stack-caption" class="text-center text-sm text-muted-foreground">{stack.caption}</p>
  <ul class="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
    {#each stack.items as item (item)}
      <li class="text-sm text-muted-foreground">{item}</li>
    {/each}
  </ul>
</section>

<section
  id="features"
  aria-labelledby="features-title"
  class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6"
>
  <p class="text-sm font-medium text-muted-foreground">
    {features.eyebrow.lead} {features.eyebrow.emphasis}
  </p>
  <h2 id="features-title" class="mt-3 text-3xl font-semibold tracking-tight">{features.title}</h2>
  <p class="mt-3 max-w-2xl text-muted-foreground">{features.description}</p>
  <ul class="mt-10 grid gap-6 sm:grid-cols-2">
    {#each features.items as item (item.title)}
      <li class="rounded-lg border border-border bg-card p-6">
        <h3 class="font-semibold">{item.title}</h3>
        <p class="mt-2 text-sm text-muted-foreground">{item.description}</p>
      </li>
    {/each}
  </ul>
</section>

<section
  id="how-it-works"
  aria-labelledby="how-it-works-title"
  class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6"
>
  <p class="text-sm font-medium text-muted-foreground">
    {steps.eyebrow.lead} {steps.eyebrow.emphasis}
  </p>
  <h2 id="how-it-works-title" class="mt-3 text-3xl font-semibold tracking-tight">
    {steps.title}
  </h2>
  <p class="mt-3 max-w-2xl text-muted-foreground">{steps.description}</p>
  <ol class="mt-10 grid gap-6 sm:grid-cols-2">
    {#each steps.items as item (item.title)}
      <li class="rounded-lg border border-border bg-card p-6">
        <h3 class="font-semibold">{item.title}</h3>
        <p class="mt-2 text-sm text-muted-foreground">{item.description}</p>
        <a href={item.link.href} class="mt-4 inline-block text-sm font-medium text-primary">
          {item.link.label}
        </a>
      </li>
    {/each}
  </ol>
</section>

<section
  id="consulting"
  aria-labelledby="consulting-title"
  class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6"
>
  <p class="text-sm font-medium text-muted-foreground">
    {agents.eyebrow.lead} {agents.eyebrow.emphasis}
  </p>
  <h2 id="consulting-title" class="mt-3 text-3xl font-semibold tracking-tight">{agents.title}</h2>
  <p class="mt-3 max-w-2xl text-muted-foreground">{agents.description}</p>
  <ul class="mt-10 grid gap-6 lg:grid-cols-3">
    {#each agents.points as point (point.title)}
      <li class="rounded-lg border border-border bg-card p-6">
        <h3 class="font-semibold">{point.title}</h3>
        <p class="mt-2 text-sm text-muted-foreground">{point.description}</p>
      </li>
    {/each}
  </ul>
</section>

<section
  id="app-starter"
  aria-labelledby="app-starter-title"
  class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6"
>
  <p class="text-sm font-medium text-muted-foreground">
    {appStarter.eyebrow.lead} {appStarter.eyebrow.emphasis}
  </p>
  <h2 id="app-starter-title" class="mt-3 text-3xl font-semibold tracking-tight">
    {appStarter.title}
  </h2>
  <p class="mt-3 max-w-2xl text-muted-foreground">{appStarter.description}</p>
  <ul class="mt-6 space-y-2">
    {#each appStarter.highlights as highlight (highlight)}
      <li class="text-muted-foreground">{highlight}</li>
    {/each}
  </ul>
  <a
    href={appStarter.action.href}
    class="mt-8 inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
  >
    {appStarter.action.label}
  </a>
</section>

<section
  id="pricing"
  aria-labelledby="pricing-title"
  class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6"
>
  <p class="text-sm font-medium text-muted-foreground">{pricing.eyebrow}</p>
  <h2 id="pricing-title" class="mt-3 text-3xl font-semibold tracking-tight">
    {@html pricing.title}
  </h2>
  <p class="mt-3 max-w-2xl text-muted-foreground">{pricing.description}</p>
  <div class="mt-10 grid gap-6 lg:grid-cols-3">
    {#each pricing.tiers as tier (tier.name)}
      <div class="rounded-lg border border-border bg-card p-6">
        <h3 class="font-semibold">{tier.name}</h3>
        <p class="mt-2 text-sm text-muted-foreground">{tier.description}</p>
        <p class="mt-4 text-3xl font-semibold">${tier.monthlyPrice}</p>
        <p class="text-sm text-muted-foreground">{pricing.monthlyLabel}</p>
        <ul class="mt-4 space-y-2">
          {#each tier.features as feature (feature)}
            <li class="text-sm text-muted-foreground">{feature}</li>
          {/each}
        </ul>
        <a
          href={tier.cta.href}
          class="mt-6 inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          {tier.cta.label}
        </a>
      </div>
    {/each}
  </div>
</section>

<section
  id="testimonials"
  aria-labelledby="testimonials-title"
  class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6"
>
  <p class="text-sm font-medium text-muted-foreground">{testimonials.eyebrow}</p>
  <h2 id="testimonials-title" class="mt-3 text-3xl font-semibold tracking-tight">
    {@html testimonials.title}
  </h2>
  <div class="mt-10 grid gap-6 lg:grid-cols-3">
    {#each testimonials.items as item (item.author)}
      <figure class="rounded-lg border border-border bg-card p-6">
        <blockquote class="text-sm">{item.quote}</blockquote>
        <figcaption class="mt-4 text-sm text-muted-foreground">
          {item.author} - {item.role}
        </figcaption>
      </figure>
    {/each}
  </div>
</section>

<section
  id="integrations"
  aria-labelledby="integrations-title"
  class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6"
>
  <p class="text-sm font-medium text-muted-foreground">{integrations.eyebrow}</p>
  <h2 id="integrations-title" class="mt-3 text-3xl font-semibold tracking-tight">
    {@html integrations.title}
  </h2>
  <p class="mt-3 max-w-2xl text-muted-foreground">{integrations.description}</p>
  <ul class="mt-10 flex flex-wrap gap-3">
    {#each integrations.items as item (item.name)}
      <li class="rounded-lg border border-border bg-card px-4 py-2 text-sm">{item.name}</li>
    {/each}
  </ul>
</section>

<section
  id="faq"
  aria-labelledby="faq-title"
  class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6"
>
  <p class="text-sm font-medium text-muted-foreground">
    {faq.eyebrow.lead} {faq.eyebrow.emphasis}
  </p>
  <h2 id="faq-title" class="mt-3 text-3xl font-semibold tracking-tight">{faq.title}</h2>
  <p class="mt-3 max-w-2xl text-muted-foreground">{faq.description}</p>
  <div class="mt-10 grid gap-6 lg:grid-cols-2">
    {#each faq.items as item (item.question)}
      <div class="rounded-lg border border-border bg-card p-6">
        <h3 class="font-semibold">{item.question}</h3>
        <p class="mt-2 text-sm text-muted-foreground">{item.answer}</p>
      </div>
    {/each}
  </div>
  <div class="mt-10 rounded-lg border border-border bg-card p-6">
    <h3 class="font-semibold">{faq.contact.title}</h3>
    <a href={faq.contact.action.href} class="mt-2 inline-block text-sm font-medium text-primary">
      {faq.contact.action.label}
    </a>
  </div>
</section>

<section
  id="contact"
  aria-labelledby="contact-title"
  class="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6"
>
  <p class="text-sm font-medium text-muted-foreground">
    {cta.eyebrow.lead} {cta.eyebrow.emphasis}
  </p>
  <h2 id="contact-title" class="mt-3 text-3xl font-semibold tracking-tight">{cta.title}</h2>
  <p class="mt-3 max-w-2xl text-muted-foreground">{cta.description}</p>
  <div class="mt-8 flex flex-wrap gap-4">
    <a
      href={cta.primaryAction.href}
      class="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
    >
      {cta.primaryAction.label}
    </a>
    <a
      href={cta.secondaryAction.href}
      class="inline-flex items-center justify-center rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
    >
      {cta.secondaryAction.label}
    </a>
  </div>
  <ul class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
    {#each cta.cards as card (card.title)}
      <li class="rounded-lg border border-border bg-card p-6">
        <h3 class="font-semibold">{card.title}</h3>
        <p class="mt-2 text-sm text-muted-foreground">{card.detail}</p>
      </li>
    {/each}
  </ul>
</section>