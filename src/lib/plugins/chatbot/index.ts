// AI chatbot plugin manifest (plan §7 Phase 2 reference product, wrapped in
// the Phase 3 uniform plugin contract). The agent, tools and widget live
// under src/lib/chatbot; the endpoints under src/routes/api/v1/chat.
//
// No widget manifest yet: the embed runtime wiring (Phase 0 scaffold) is not
// connected to product widgets; the /chat demo page and any embed call the
// same public endpoints.

import type { Plugin, PluginManifest } from '@/lib/plugins/contract'
import type { PluginContext, PluginEvent } from '@/lib/plugins/types'

export const CHATBOT_MANIFEST: PluginManifest = {
  id: 'ai-chatbot',
  name: 'AI Chatbot',
  version: '1.0.0',
  dataModel: {
    namespace: 'chatbot',
    tables: ['chatbot_conversations', 'chatbot_messages'],
  },
  apiEndpoints: [
    { method: 'POST', path: '/api/v1/chat' },
    { method: 'GET', path: '/api/v1/chat/conversations' },
    { method: 'GET', path: '/api/v1/chat/conversations/:id' },
  ],
  eventHooks: [],
}

export function createChatbotPlugin(): Plugin {
  return {
    manifest: CHATBOT_MANIFEST,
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
