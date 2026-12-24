import { TemplateGenerator } from '@/components/template-generator'
import { LuminaryClient } from '@/components/luminary/LuminaryClient'
import { createMetadata } from '@/lib/metadata'

export const metadata = createMetadata({
  title: 'Free Site Generator',
  description: 'Generate your next website template with AI. Next.js 16 App Router + Bootstrap 5, ready to drop into any project.',
  path: '/generate-template',
})

export default function GenerateTemplatePage() {
  return (
    <main id="main" className="pt-24">
      <LuminaryClient />
      <TemplateGenerator />
    </main>
  )
}
