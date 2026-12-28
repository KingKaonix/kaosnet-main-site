// Plugin contract: manifest, org-scoped data model, endpoints, widget, jobs, and event hooks.

import { isEmbedMountMode } from '@/lib/embed/runtime'
import type { EmbedMountMode } from '@/lib/embed/runtime'
import { PLUGIN_EVENT_TYPES, isPluginEventType } from '@/lib/plugins/types'
import type { PluginContext, PluginEvent, PluginEventType } from '@/lib/plugins/types'

export type PluginApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export const PLUGIN_API_METHODS: readonly PluginApiMethod[] = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
]

export function isPluginApiMethod(value: string): value is PluginApiMethod {
  return PLUGIN_API_METHODS.some((method) => method === value)
}

export type PluginApiEndpoint = {
  method: PluginApiMethod
  path: string
}

// Every table carries the namespace prefix and every row is scoped to org_id.
export type PluginDataModel = {
  namespace: string
  tables: string[]
}

export type PluginWidgetManifest = {
  mount: EmbedMountMode
  entry: string
}

export type PluginJobManifest = {
  type: string
}

export type PluginManifest = {
  id: string
  name: string
  version: string
  dataModel: PluginDataModel
  apiEndpoints: PluginApiEndpoint[]
  widget?: PluginWidgetManifest
  jobs?: PluginJobManifest[]
  eventHooks: PluginEventType[]
}

export interface Plugin {
  readonly manifest: PluginManifest
  install(context: PluginContext): Promise<void>
  uninstall(context: PluginContext): Promise<void>
  register(context: PluginContext): Promise<void>
  handleEvent(event: PluginEvent): Promise<void>
}

export type ManifestValidation =
  | { valid: true; manifest: PluginManifest }
  | { valid: false; errors: string[] }

const PLUGIN_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const VERSION_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/
const NAMESPACE_PATTERN = /^[a-z][a-z0-9_]*$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function validateManifest(input: unknown): ManifestValidation {
  if (!isRecord(input)) {
    return { valid: false, errors: ['manifest must be an object'] }
  }

  const errors: string[] = []

  if (typeof input.id !== 'string' || !PLUGIN_ID_PATTERN.test(input.id)) {
    errors.push('id must be a non-empty kebab-case string')
  }
  if (typeof input.name !== 'string' || input.name.trim().length === 0) {
    errors.push('name must be a non-empty string')
  }
  if (typeof input.version !== 'string' || !VERSION_PATTERN.test(input.version)) {
    errors.push('version must be a semver string such as 1.0.0')
  }
  validateDataModel(input.dataModel, errors)
  validateApiEndpoints(input.apiEndpoints, errors)
  if (input.widget !== undefined) {
    validateWidget(input.widget, errors)
  }
  if (input.jobs !== undefined) {
    validateJobs(input.jobs, errors)
  }
  validateEventHooks(input.eventHooks, errors)

  if (errors.length > 0) {
    return { valid: false, errors }
  }
  return { valid: true, manifest: input as PluginManifest }
}

export function pluginHandlesEvent(manifest: PluginManifest, type: PluginEventType): boolean {
  return manifest.eventHooks.includes(type)
}

function validateDataModel(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push('dataModel must be an object')
    return
  }
  if (typeof value.namespace !== 'string' || !NAMESPACE_PATTERN.test(value.namespace)) {
    errors.push('dataModel.namespace must be a lowercase identifier such as chatbot')
  }
  if (!Array.isArray(value.tables)) {
    errors.push('dataModel.tables must be an array of table names')
    return
  }
  value.tables.forEach((table: unknown, index: number) => {
    if (typeof table !== 'string' || table.trim().length === 0) {
      errors.push(`dataModel.tables[${index}] must be a non-empty string`)
    }
  })
}

function validateApiEndpoints(value: unknown, errors: string[]): void {
  if (!Array.isArray(value)) {
    errors.push('apiEndpoints must be an array')
    return
  }
  value.forEach((endpoint: unknown, index: number) => {
    if (!isRecord(endpoint)) {
      errors.push(`apiEndpoints[${index}] must be an object`)
      return
    }
    if (typeof endpoint.method !== 'string' || !isPluginApiMethod(endpoint.method)) {
      errors.push(`apiEndpoints[${index}].method must be one of ${PLUGIN_API_METHODS.join(', ')}`)
    }
    if (typeof endpoint.path !== 'string' || !endpoint.path.startsWith('/')) {
      errors.push(`apiEndpoints[${index}].path must start with /`)
    }
  })
}

function validateWidget(value: unknown, errors: string[]): void {
  if (!isRecord(value)) {
    errors.push('widget must be an object')
    return
  }
  if (typeof value.mount !== 'string' || !isEmbedMountMode(value.mount)) {
    errors.push('widget.mount must be one of script-tag, iframe, or shadow-dom')
    return
  }
  if (typeof value.entry !== 'string' || value.entry.trim().length === 0) {
    errors.push('widget.entry must be a non-empty string')
  }
}

function validateJobs(value: unknown, errors: string[]): void {
  if (!Array.isArray(value)) {
    errors.push('jobs must be an array')
    return
  }
  value.forEach((job: unknown, index: number) => {
    if (!isRecord(job) || typeof job.type !== 'string' || job.type.trim().length === 0) {
      errors.push(`jobs[${index}] must declare a non-empty type`)
    }
  })
}

function validateEventHooks(value: unknown, errors: string[]): void {
  if (!Array.isArray(value)) {
    errors.push('eventHooks must be an array')
    return
  }
  const seen = new Set<PluginEventType>()
  value.forEach((hook: unknown, index: number) => {
    if (typeof hook !== 'string' || !isPluginEventType(hook)) {
      errors.push(`eventHooks[${index}] must be one of ${PLUGIN_EVENT_TYPES.join(', ')}`)
      return
    }
    if (seen.has(hook)) {
      errors.push(`eventHooks[${index}] repeats ${hook}`)
      return
    }
    seen.add(hook)
  })
}
