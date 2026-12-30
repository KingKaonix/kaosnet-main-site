// Plugin registry (plan §7 Phase 3: "Each product = plugin behind the
// uniform contract"). Every product ships a manifest validated by
// validateManifest() at registration; routes and tooling read capabilities
// from here instead of hard-coding endpoint lists. The Phase 3 products
// (scheduling, site-template-generator, deep-seo-audit) join the Phase 2
// reference product (ai-chatbot).

import { validateManifest } from '@/lib/plugins/contract'
import type { Plugin } from '@/lib/plugins/contract'
import { createChatbotPlugin } from '@/lib/plugins/chatbot'
import { createSchedulingPlugin } from '@/lib/plugins/scheduling'
import { createSeoAuditPlugin } from '@/lib/plugins/seo-audit'
import { createTemplateGeneratorPlugin } from '@/lib/plugins/template-generator'

export const PLUGIN_REGISTRY: readonly Plugin[] = [
  createChatbotPlugin(),
  createSchedulingPlugin(),
  createTemplateGeneratorPlugin(),
  createSeoAuditPlugin(),
]

export function getPlugin(id: string): Plugin | undefined {
  return PLUGIN_REGISTRY.find((plugin) => plugin.manifest.id === id)
}

export type RegistryValidation = { valid: boolean; errors: string[] }

/**
 * Validate every registered manifest. Used by the registry test and by
 * startup hardening; a built-in whose manifest fails validation is a bug,
 * not a runtime condition.
 */
export function validateRegistry(): RegistryValidation {
  const errors: string[] = []
  for (const plugin of PLUGIN_REGISTRY) {
    const result = validateManifest(plugin.manifest)
    if (!result.valid) {
      errors.push(`${plugin.manifest.id}: ${result.errors.join('; ')}`)
    }
  }
  const ids = PLUGIN_REGISTRY.map((plugin) => plugin.manifest.id)
  if (new Set(ids).size !== ids.length) {
    errors.push('duplicate plugin ids in registry')
  }
  return { valid: errors.length === 0, errors }
}
