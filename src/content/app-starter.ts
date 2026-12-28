import { AppWindowIcon } from 'lucide-svelte'

import appStarterDark from '@/content/images/app-starter-dark.webp'
import appStarterLight from '@/content/images/app-starter-light.webp'

export const appStarter = {
  eyebrow: { icon: AppWindowIcon, lead: 'Kaos Digital', emphasis: 'Systems' },
  title: 'Everything Your Business Needs, Connected',
  description:
    'From your website to booking, chat, and reviews - Kaos Digital brings your systems together so you can focus on running your business.',
  highlights: [
    'Modern websites built for local SEO',
    'Automated booking, chat, and reviews',
    'Hands-on support from setup to scale',
  ],
  action: { label: 'Request Consultation', href: '#contact' },
  images: { light: appStarterLight, dark: appStarterDark },
}
