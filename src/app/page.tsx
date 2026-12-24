import { LuminaryConsulting } from '@/components/luminary/Consulting'
import { LuminaryFAQ } from '@/components/luminary/FAQ'
import { LuminaryFeatures } from '@/components/luminary/Features'
import { LuminaryFooter } from '@/components/luminary/Footer'
import { LuminaryHero } from '@/components/luminary/Hero'
import { LuminaryIntegrations } from '@/components/luminary/Integrations'
import { LuminaryClient } from '@/components/luminary/LuminaryClient'
import { LuminaryPricing } from '@/components/luminary/Pricing'
import { LuminaryTestimonials } from '@/components/luminary/Testimonials'
import { TemplateGenerator } from '@/components/template-generator'
import { createMetadata } from '@/lib/metadata'

import { LogoTicker } from './LogoTicker'

export const metadata = createMetadata({ path: '/' })

export default function Home() {
  return (
    <>
      <LuminaryHero />
      <LogoTicker />
      <LuminaryFeatures />
      <div
        className="luminary-divider luminary-reveal"
        role="separator"
        aria-label="Section divider"
      />
      <LuminaryConsulting />
      <div
        className="luminary-divider luminary-reveal"
        role="separator"
        aria-label="Section divider"
      />
      <LuminaryPricing />
      <div
        className="luminary-divider luminary-reveal"
        role="separator"
        aria-label="Section divider"
      />
      <LuminaryTestimonials />
      <div
        className="luminary-divider luminary-reveal"
        role="separator"
        aria-label="Section divider"
      />
      <LuminaryIntegrations />
      <div
        className="luminary-divider luminary-reveal"
        role="separator"
        aria-label="Section divider"
      />
      <LuminaryFAQ />
      <TemplateGenerator />
      <LuminaryFooter />
      <LuminaryClient />
    </>
  )
}
