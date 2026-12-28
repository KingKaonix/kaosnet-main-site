import { GlobeIcon, CalendarClockIcon, BotIcon, StarIcon, type Icon } from 'lucide-svelte'
type LucideIcon = typeof Icon

export type FeatureVisual =
  | 'prerender'
  | 'metadata'
  | 'quality'
  | 'no-javascript'
  | 'content'
  | 'presets'

type FeatureItem = {
  visual: FeatureVisual
  title: string
  description: string
  link?: { label: string; href: string }
}

export const features = {
  eyebrow: { icon: GlobeIcon, lead: 'Everything', emphasis: 'You Need' },
  title: 'Four Automated Products',
  description:
    'Everything local businesses need to run online - websites, booking, AI chat, and reviews. All automated, all in one place.',
  items: [
    {
      visual: 'prerender',
      title: 'Websites',
      description:
        'Modern, fast websites built for local SEO. Includes hosting, SSL, and easy content updates.',
    },
    {
      visual: 'metadata',
      title: 'Booking System',
      description:
        'Online scheduling with calendar sync, automated reminders, and payment integration.',
    },
    {
      visual: 'quality',
      title: 'AI Integration',
      description:
        'Smart AI tools connected to your business. Automate workflows, capture leads, and streamline operations.',
    },
    {
      visual: 'no-javascript',
      title: 'Review Management',
      description:
        'Automated review requests, response drafting, and reputation monitoring across platforms.',
    },
  ] satisfies FeatureItem[] as FeatureItem[],
  extras: [
    {
      icon: CalendarClockIcon,
      title: 'Process Automation Audit',
      description: 'We review your current setup and show you exactly what to automate first.',
    },
    {
      icon: BotIcon,
      title: 'Tool Selection & Integration',
      description: 'Pick the right tools and connect them so your systems work together.',
    },
    {
      icon: StarIcon,
      title: 'Team Training & Documentation',
      description: 'Hands-on guidance so your team can run and scale with confidence.',
    },
    {
      icon: GlobeIcon,
      title: 'Ongoing Optimization',
      description:
        'We stay - helping you automate operations, reduce manual work, and grow revenue.',
    },
  ] satisfies { icon: LucideIcon; title: string; description: string }[],
}
