// Site template generator plugin (plan §7 Phase 3: URL → scrape → demo;
// demo in the member profile area; source code paywalled until Phase 4
// billing). Uniform contract: manifest + lifecycle; the scrape pipeline lives
// in ./scraper; endpoints under src/routes/api/v1/templates.

import type { Plugin, PluginManifest } from '@/lib/plugins/contract'
import type { PluginContext, PluginEvent } from '@/lib/plugins/types'
import { generatePreview, type ExtractedPage, type PreviewTokens } from './scraper'

export const TEMPLATE_GENERATOR_MANIFEST: PluginManifest = {
  id: 'site-template-generator',
  name: 'Site Template Generator',
  version: '1.0.0',
  dataModel: {
    namespace: 'templates',
    tables: ['template_demos'],
  },
  apiEndpoints: [
    { method: 'GET', path: '/api/v1/templates' },
    { method: 'POST', path: '/api/v1/templates' },
    { method: 'GET', path: '/api/v1/templates/:id' },
    // Paywalled artifact: 402 payment_required until Phase 4 billing flips
    // the entitlement (src/lib/billing/entitlements.ts).
    { method: 'GET', path: '/api/v1/templates/:id/source' },
  ],
  eventHooks: [],
}

export type TemplateDemoRow = {
  id: string
  sourceUrl: string
  status: string
  title: string | null
  metaDescription: string | null
  faviconUrl: string | null
  ogImageUrl: string | null
  headings: unknown
  colors: unknown
  preview: unknown
  error: string | null
  createdAt: Date
  updatedAt: Date
}

/** Scrape result handed to the route layer for persistence. */
export type ScrapeResult = {
  extracted: ExtractedPage
  preview: PreviewTokens
  finalUrl: string
  byteLength: number
}

export function createTemplateGeneratorPlugin(): Plugin {
  return {
    manifest: TEMPLATE_GENERATOR_MANIFEST,
    install(_context: PluginContext): Promise<void> {
      return Promise.resolve()
    },
    uninstall(_context: PluginContext): Promise<void> {
      return Promise.resolve()
    },
    register(_context: PluginContext): Promise<void> {
      return Promise.resolve()
    },
    handleEvent(_event: PluginEvent): Promise<void> {
      return Promise.resolve()
    },
  }
}

export { generatePreview }
