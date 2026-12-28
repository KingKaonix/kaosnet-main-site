import { GlobeIcon, CalendarClockIcon, BotIcon, StarIcon, type Icon } from 'lucide-svelte'
type LucideIcon = typeof Icon

export const cta = {
  eyebrow: { lead: 'Hands-On', emphasis: 'Consulting' },
  title: 'Ready To Automate?',
  description:
    "Book a free consultation. We'll audit your current setup and show you exactly what to automate first.",
  primaryAction: { label: 'Request Consultation', href: 'mailto:hello@kaosnet.org' },
  secondaryAction: { label: 'See Services', href: '#features' },
  cards: [
    { icon: GlobeIcon, title: 'Websites', detail: 'Modern, fast, built for local SEO' },
    { icon: CalendarClockIcon, title: 'Booking', detail: 'Scheduling, reminders, payments' },
    { icon: BotIcon, title: 'AI Integration', detail: 'Smart AI tools connected to your business' },
    { icon: StarIcon, title: 'Reviews', detail: 'Automated requests and monitoring' },
  ] satisfies { icon: LucideIcon; title: string; detail: string }[],
}
