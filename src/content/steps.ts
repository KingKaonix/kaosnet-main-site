import { RouteIcon } from 'lucide-svelte'

export type StepVisual = 'clone' | 'content' | 'preset' | 'deploy'

export const steps = {
  eyebrow: { icon: RouteIcon, lead: 'Hands-On', emphasis: 'Consulting' },
  title: 'How We Work',
  description:
    'Not just software - we work with your team to implement, optimize, and scale. From setup to ongoing strategy.',
  primaryAction: { label: 'Request Consultation', href: '#contact' },
  secondaryAction: { label: 'See Services', href: '#features' },
  items: [
    {
      visual: 'clone',
      title: 'Audit & Plan',
      description: 'We review your current setup and show you exactly what to automate first.',
      link: { label: 'Get Started', href: '#contact' },
    },
    {
      visual: 'content',
      title: 'Build & Integrate',
      description:
        'We set up your website, booking, chat, and reviews - connected and ready to run.',
      link: { label: 'See Services', href: '#features' },
    },
    {
      visual: 'preset',
      title: 'Train Your Team',
      description: 'Hands-on training and documentation so your team can run with confidence.',
      link: { label: 'Learn More', href: '#contact' },
    },
    {
      visual: 'deploy',
      title: 'Optimize & Grow',
      description:
        'We stay - helping you automate operations, reduce manual work, and grow revenue.',
      link: { label: 'Request Consultation', href: '#contact' },
    },
  ] satisfies {
    visual: StepVisual
    title: string
    description: string
    link: { label: string; href: string }
  }[],
}
