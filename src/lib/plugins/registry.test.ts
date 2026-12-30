import { describe, expect, it } from 'vitest'

import { PLUGIN_REGISTRY, getPlugin, validateRegistry } from '@/lib/plugins/registry'
import { validateManifest } from '@/lib/plugins/contract'

describe('plugin registry', () => {
  it('ships the four plan products', () => {
    expect(PLUGIN_REGISTRY.map((plugin) => plugin.manifest.id).sort()).toEqual([
      'ai-chatbot',
      'deep-seo-audit',
      'scheduling',
      'site-template-generator',
    ])
  })

  it('validates every manifest through the uniform contract', () => {
    const result = validateRegistry()
    expect(result.valid).toBe(true)
    expect(result.errors).toEqual([])
  })

  it('accepts each manifest individually too', () => {
    for (const plugin of PLUGIN_REGISTRY) {
      const result = validateManifest(plugin.manifest)
      expect(result.valid, plugin.manifest.id).toBe(true)
    }
  })

  it('resolves plugins by id', () => {
    expect(getPlugin('scheduling')?.manifest.name).toBe('Native Scheduling')
    expect(getPlugin('deep-seo-audit')?.manifest.id).toBe('deep-seo-audit')
    expect(getPlugin('nope')).toBeUndefined()
  })

  it('implements the full plugin lifecycle surface', () => {
    for (const plugin of PLUGIN_REGISTRY) {
      expect(typeof plugin.install).toBe('function')
      expect(typeof plugin.uninstall).toBe('function')
      expect(typeof plugin.register).toBe('function')
      expect(typeof plugin.handleEvent).toBe('function')
      expect(plugin.manifest.version).toMatch(/^\d+\.\d+\.\d+/)
    }
  })
})
