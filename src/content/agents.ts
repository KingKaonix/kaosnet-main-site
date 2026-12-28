import { BookOpenCheckIcon, BotIcon, HandshakeIcon, type Icon } from 'lucide-svelte'
type LucideIcon = typeof Icon

export const agents = {
  eyebrow: { icon: HandshakeIcon, lead: 'Built For', emphasis: 'Local Business' },
  title: 'Move Faster With Expert Guidance',
  description:
    'Most agencies sell you a website and disappear. We stay - helping you automate operations, reduce manual work, and grow revenue.',
  points: [
    {
      icon: BookOpenCheckIcon,
      title: 'Process Automation Audit',
      description:
        'We review your current setup and identify the highest-impact automations first.',
    },
    {
      icon: BotIcon,
      title: 'Tool Selection & Integration',
      description: 'We pick the right tools and connect them so your systems work together.',
    },
    {
      icon: HandshakeIcon,
      title: 'Team Training & Documentation',
      description:
        'Hands-on training and clear documentation so your team can run with confidence.',
    },
  ] satisfies { icon: LucideIcon; title: string; description: string }[],
}
