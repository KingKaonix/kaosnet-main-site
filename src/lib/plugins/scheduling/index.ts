// Native scheduling / booking plugin (plan §7 Phase 3, in-house — no
// Cal.com). Uniform contract (src/lib/plugins/contract.ts): manifest +
// lifecycle. The booking/slot logic lives in ./service; the API routes under
// src/routes/api/v1/scheduling are the plugin's endpoints.
//
// No widget manifest yet: the embed runtime wiring (Phase 0 scaffold) is not
// connected to product widgets; the booking demo page /book exercises the
// same public endpoints an embed would call.

import type { Plugin, PluginManifest } from '@/lib/plugins/contract'
import type { PluginContext, PluginEvent } from '@/lib/plugins/types'

export const SCHEDULING_MANIFEST: PluginManifest = {
  id: 'scheduling',
  name: 'Native Scheduling',
  version: '1.0.0',
  dataModel: {
    namespace: 'scheduling',
    tables: ['scheduling_services', 'scheduling_availability', 'scheduling_bookings'],
  },
  apiEndpoints: [
    { method: 'GET', path: '/api/v1/scheduling/catalog' },
    { method: 'GET', path: '/api/v1/scheduling/slots' },
    { method: 'POST', path: '/api/v1/scheduling/bookings' },
    { method: 'GET', path: '/api/v1/scheduling/bookings' },
    { method: 'PATCH', path: '/api/v1/scheduling/bookings/:id' },
    { method: 'GET', path: '/api/v1/scheduling/services' },
    { method: 'POST', path: '/api/v1/scheduling/services' },
    { method: 'PATCH', path: '/api/v1/scheduling/services/:id' },
    { method: 'DELETE', path: '/api/v1/scheduling/services/:id' },
    { method: 'GET', path: '/api/v1/scheduling/availability' },
    { method: 'POST', path: '/api/v1/scheduling/availability' },
    { method: 'DELETE', path: '/api/v1/scheduling/availability/:id' },
  ],
  eventHooks: [],
}

/**
 * Built-in plugin: lifecycle hooks are no-ops (the plugin is registered in
 * code via the registry, not installed per-org); handleEvent is unused
 * because the manifest subscribes to no events.
 */
export function createSchedulingPlugin(): Plugin {
  return {
    manifest: SCHEDULING_MANIFEST,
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
