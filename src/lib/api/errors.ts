// Shared API error model (plan §7 Phase 2: versioned, documented,
// authenticated API). Every failure crossing the API boundary is an ApiError
// with an HTTP status, a stable machine code, and a human message; endpoints
// serialize it through jsonError() so the wire format stays uniform.

export type ApiErrorCode =
  | 'bad_request'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'payment_required'
  | 'internal'

export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode
  readonly details?: unknown

  constructor(status: number, code: ApiErrorCode, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export function badRequest(message: string, details?: unknown): ApiError {
  return new ApiError(400, 'bad_request', message, details)
}

export function unauthorized(message = 'Authentication required'): ApiError {
  return new ApiError(401, 'unauthorized', message)
}

export function forbidden(message: string): ApiError {
  return new ApiError(403, 'forbidden', message)
}

export function notFound(message: string): ApiError {
  return new ApiError(404, 'not_found', message)
}

export function conflict(message: string, details?: unknown): ApiError {
  return new ApiError(409, 'conflict', message, details)
}

/**
 * Paywalled artifact (plan §7 Phase 3/4): the resource exists but the
 * caller's org lacks the product entitlement. Phase 4 billing flips the
 * entitlement; until then these answers stay locked (see
 * src/lib/billing/entitlements.ts).
 */
export function paymentRequired(message: string, details?: unknown): ApiError {
  return new ApiError(402, 'payment_required', message, details)
}

export function internal(message = 'Internal server error'): ApiError {
  return new ApiError(500, 'internal', message)
}
