// Uniform API response envelope (plan §7 Phase 2). Successes serialize as
// { data: ... }; failures as { error: { code, message, details? } }. The
// envelope is framework-agnostic: plain Response builders usable from any
// SvelteKit server endpoint (or test).

import { ApiError, badRequest, internal } from '@/lib/api/errors'
import type { ApiErrorCode } from '@/lib/api/errors'

export type ApiOk<T> = { data: T }

export type ApiErrorBody = {
  error: { code: ApiErrorCode; message: string; details?: unknown }
}

export function jsonOk<T>(data: T, init?: ResponseInit): Response {
  const body: ApiOk<T> = { data }
  return new Response(JSON.stringify(body), {
    ...init,
    headers: { 'content-type': 'application/json', ...init?.headers },
  })
}

/**
 * Serialize a caught error to the error envelope. ApiError instances keep
 * their status/code/message; anything else becomes an opaque 500 (the real
 * error is logged, never leaked to the client).
 */
export function jsonError(error: unknown, init?: ResponseInit): Response {
  if (error instanceof ApiError) {
    const body: ApiErrorBody = {
      error: { code: error.code, message: error.message },
    }
    if (error.details !== undefined) {
      body.error.details = error.details
    }
    return new Response(JSON.stringify(body), {
      ...init,
      status: error.status,
      headers: { 'content-type': 'application/json', ...init?.headers },
    })
  }
  console.error('[api] unhandled error:', error)
  const fallback = internal()
  const body: ApiErrorBody = { error: { code: fallback.code, message: fallback.message } }
  return new Response(JSON.stringify(body), {
    ...init,
    status: 500,
    headers: { 'content-type': 'application/json', ...init?.headers },
  })
}

/**
 * Parse a JSON request body, converting malformed JSON into a 400 ApiError
 * instead of an opaque framework failure.
 */
export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    throw badRequest('Request body must be valid JSON')
  }
}
