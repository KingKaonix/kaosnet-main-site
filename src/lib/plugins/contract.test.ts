import { describe, expect, it, vi } from 'vitest'

import { pluginHandlesEvent, validateManifest } from '@/lib/plugins/contract'
import type { Plugin, PluginManifest } from '@/lib/plugins/contract'
import { PLUGIN_EVENT_TYPES, isPluginEventType } from '@/lib/plugins/types'
import type { PluginEvent, PluginEventHandler } from '@/lib/plugins/types'

const chatbotManifest: PluginManifest = {
  id: 'ai-chatbot',
  name: 'AI Chatbot',
  version: '1.0.0',
  dataModel: { namespace: 'chatbot', tables: ['conversations', 'messages'] },
  apiEndpoints: [
    { method: 'POST', path: '/api/plugins/chatbot/messages' },
    { method: 'GET', path: '/api/plugins/chatbot/history' },
  ],
  widget: { mount: 'shadow-dom', entry: '/embed/chatbot.js' },
  jobs: [{ type: 'chatbot-follow-up' }],
  eventHooks: ['lead.captured', 'client.created'],
}

const auditManifest: PluginManifest = {
  id: 'deep-seo-audit',
  name: 'Deep SEO Audit',
  version: '0.1.0',
  dataModel: { namespace: 'seo_audit', tables: ['reports'] },
  apiEndpoints: [{ method: 'GET', path: '/api/plugins/seo-audit/report' }],
  eventHooks: ['lead.captured'],
}

describe('plugin manifest validation', () => {
  it('accepts a complete manifest', () => {
    expect(validateManifest(chatbotManifest)).toEqual({ valid: true, manifest: chatbotManifest })
  })

  it('accepts a manifest without widget or jobs', () => {
    expect(validateManifest(auditManifest)).toEqual({ valid: true, manifest: auditManifest })
  })

  it('rejects a value that is not an object', () => {
    expect(validateManifest(null).valid).toBe(false)
    expect(validateManifest('ai-chatbot').valid).toBe(false)
    expect(validateManifest([]).valid).toBe(false)
  })

  it('rejects an id that is not kebab-case', () => {
    const result = validateManifest({ ...chatbotManifest, id: 'AI_Chatbot' })
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors).toContain('id must be a non-empty kebab-case string')
    }
  })

  it('rejects a version that is not semver', () => {
    const result = validateManifest({ ...chatbotManifest, version: 'v1' })
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors).toContain('version must be a semver string such as 1.0.0')
    }
  })

  it('rejects a data model without a namespace', () => {
    const result = validateManifest({ ...chatbotManifest, dataModel: { tables: ['x'] } })
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors).toContain(
        'dataModel.namespace must be a lowercase identifier such as chatbot',
      )
    }
  })

  it('rejects an API endpoint with an unknown method', () => {
    const result = validateManifest({
      ...chatbotManifest,
      apiEndpoints: [{ method: 'TRACE', path: '/api/x' }],
    })
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors).toContain(
        'apiEndpoints[0].method must be one of GET, POST, PUT, PATCH, DELETE',
      )
    }
  })

  it('rejects an endpoint path that does not start with a slash', () => {
    const result = validateManifest({
      ...chatbotManifest,
      apiEndpoints: [{ method: 'GET', path: 'api/x' }],
    })
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors).toContain('apiEndpoints[0].path must start with /')
    }
  })

  it('rejects a widget with an unknown mount mode', () => {
    const result = validateManifest({
      ...chatbotManifest,
      widget: { mount: 'canvas', entry: '/embed/x.js' },
    })
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors).toContain(
        'widget.mount must be one of script-tag, iframe, or shadow-dom',
      )
    }
  })

  it('rejects a job without a type', () => {
    const result = validateManifest({ ...chatbotManifest, jobs: [{}] })
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors).toContain('jobs[0] must declare a non-empty type')
    }
  })

  it('rejects an unknown event hook', () => {
    const result = validateManifest({ ...chatbotManifest, eventHooks: ['lead.deleted'] })
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors).toContain('eventHooks[0] must be one of lead.captured, client.created')
    }
  })

  it('rejects duplicate event hooks', () => {
    const result = validateManifest({
      ...chatbotManifest,
      eventHooks: ['lead.captured', 'lead.captured'],
    })
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors).toContain('eventHooks[1] repeats lead.captured')
    }
  })

  it('collects every error in one pass', () => {
    const result = validateManifest({})
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.errors).toHaveLength(6)
    }
  })
})

describe('event hooks', () => {
  it('recognises only the known event hook types', () => {
    expect(PLUGIN_EVENT_TYPES).toEqual(['lead.captured', 'client.created'])
    expect(isPluginEventType('lead.captured')).toBe(true)
    expect(isPluginEventType('client.created')).toBe(true)
    expect(isPluginEventType('lead.deleted')).toBe(false)
  })

  it('reports the events a manifest subscribes to', () => {
    expect(pluginHandlesEvent(chatbotManifest, 'lead.captured')).toBe(true)
    expect(pluginHandlesEvent(chatbotManifest, 'client.created')).toBe(true)
    expect(pluginHandlesEvent(auditManifest, 'client.created')).toBe(false)
  })

  it('delivers a typed payload to a subscribed handler', () => {
    let received: PluginEvent<'lead.captured'> | undefined
    const handler: PluginEventHandler<'lead.captured'> = (event) => {
      received = event
    }

    const event: PluginEvent<'lead.captured'> = {
      type: 'lead.captured',
      timestamp: '2026-12-27T09:00:00.000Z',
      payload: {
        orgId: 'org-1',
        leadId: 'lead-1',
        email: 'visitor@example.com',
        name: 'Visitor One',
        source: 'chat-widget',
      },
    }

    handler(event)

    expect(received?.type).toBe('lead.captured')
    expect(received?.payload.email).toBe('visitor@example.com')
  })

  it('routes an event into the plugin handleEvent implementation', async () => {
    const handled: PluginEvent[] = []
    const plugin: Plugin = {
      manifest: chatbotManifest,
      install: vi.fn(),
      uninstall: vi.fn(),
      register: vi.fn(),
      handleEvent: async (event) => {
        handled.push(event)
      },
    }

    await plugin.handleEvent({
      type: 'client.created',
      timestamp: '2026-12-27T09:05:00.000Z',
      payload: { orgId: 'org-1', clientId: 'client-1', name: 'Acme Ltd' },
    })

    expect(handled).toHaveLength(1)
    expect(handled[0]?.type).toBe('client.created')
  })
})
