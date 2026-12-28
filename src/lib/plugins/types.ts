// Shared plugin types: context, events, and handler signatures.

// Structural seam for the org-scoped data handle; Phase 1 binds it to Drizzle.
export interface PluginDatabase {
  readonly orgId: string
  readonly namespace: string
}

// Structural seam for the session handle; Phase 2 binds it to Better Auth.
export interface PluginAuth {
  readonly userId: string
  readonly orgId: string
  hasRole(role: string): boolean
}

export interface PluginContext {
  readonly orgId: string
  readonly userId: string
  readonly db: PluginDatabase
  readonly auth: PluginAuth
}

export const PLUGIN_EVENT_TYPES = ['lead.captured', 'client.created'] as const

export type PluginEventType = (typeof PLUGIN_EVENT_TYPES)[number]

export function isPluginEventType(value: string): value is PluginEventType {
  return PLUGIN_EVENT_TYPES.some((type) => type === value)
}

export type LeadCapturedPayload = {
  orgId: string
  leadId: string
  email: string
  name: string
  source: string
}

export type ClientCreatedPayload = {
  orgId: string
  clientId: string
  name: string
}

export type PluginEventPayloads = {
  'lead.captured': LeadCapturedPayload
  'client.created': ClientCreatedPayload
}

export type PluginEvent<TType extends PluginEventType = PluginEventType> = {
  type: TType
  payload: PluginEventPayloads[TType]
  timestamp: string
}

export type PluginEventHandler<TType extends PluginEventType = PluginEventType> = (
  event: PluginEvent<TType>,
) => void | Promise<void>
