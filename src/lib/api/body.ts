// Request-body validation helpers for the versioned API (plan §7 Phase 2).
// Every field crossing the wire boundary is untrusted: these helpers convert
// malformed input into 400 ApiErrors with field-specific messages, so
// endpoints stay declarative and error responses stay uniform.

import { badRequest } from '@/lib/api/errors'
import { isUuid } from '@/lib/api/org'

export type JsonRecord = Record<string, unknown>

export function asRecord(
  value: unknown,
  message = 'Request body must be a JSON object',
): JsonRecord {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw badRequest(message)
  }
  return value as JsonRecord
}

export function requiredString(
  record: JsonRecord,
  field: string,
  options?: { maxLength?: number },
): string {
  const value = record[field]
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw badRequest(`"${field}" is required`)
  }
  const maxLength = options?.maxLength ?? 8000
  if (value.length > maxLength) {
    throw badRequest(`"${field}" is too long (max ${maxLength} characters)`)
  }
  return value.trim()
}

export function optionalString(
  record: JsonRecord,
  field: string,
  maxLength = 2000,
): string | undefined {
  const value = record[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw badRequest(`"${field}" must be a string`)
  }
  if (value.length > maxLength) {
    throw badRequest(`"${field}" is too long (max ${maxLength} characters)`)
  }
  const trimmed = value.trim()
  return trimmed.length === 0 ? undefined : trimmed
}

export function optionalUuid(record: JsonRecord, field: string): string | undefined {
  const value = record[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string' || !isUuid(value)) {
    throw badRequest(`"${field}" must be a uuid`)
  }
  return value
}

/** Read an optional uuid query parameter (member endpoints' ?orgId=). */
export function optionalUuidParam(url: URL, field: string): string | undefined {
  const value = url.searchParams.get(field)
  if (value === null) return undefined
  if (!isUuid(value)) {
    throw badRequest(`"${field}" query parameter must be a uuid`)
  }
  return value
}
