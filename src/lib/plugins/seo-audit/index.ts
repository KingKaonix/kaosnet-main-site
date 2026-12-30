// Deep SEO audit plugin (plan §7 Phase 3: free teaser → paywalled PDF via
// pdfkit). Uniform contract: manifest + lifecycle; the check engine lives in
// ./checks, the PDF renderer in ./pdf; endpoints under
// src/routes/api/v1/seo-audits. Audits reuse the flywheel `audits` +
// `reports` tables (scopeType 'seo'), so the data model lists those.

import type { Plugin, PluginManifest } from '@/lib/plugins/contract'
import type { PluginContext, PluginEvent } from '@/lib/plugins/types'

export const SEO_AUDIT_MANIFEST: PluginManifest = {
  id: 'deep-seo-audit',
  name: 'Deep SEO Audit',
  version: '1.0.0',
  dataModel: {
    namespace: 'seo_audit',
    tables: ['audits', 'reports'],
  },
  apiEndpoints: [
    { method: 'POST', path: '/api/v1/seo-audits' },
    { method: 'GET', path: '/api/v1/seo-audits' },
    { method: 'GET', path: '/api/v1/seo-audits/:id' },
    // Paywalled artifact: 402 payment_required until Phase 4 billing flips
    // the entitlement (src/lib/billing/entitlements.ts).
    { method: 'GET', path: '/api/v1/seo-audits/:id/report.pdf' },
  ],
  eventHooks: [],
}

export function createSeoAuditPlugin(): Plugin {
  return {
    manifest: SEO_AUDIT_MANIFEST,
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
