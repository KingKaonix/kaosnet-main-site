// Session binding for the versioned API (plan §7 Phase 2). Member-facing
// endpoints resolve the caller through Better Auth sessions: the request
// headers carry the session cookie/token, `getAuth().api.getSession` validates
// it against the database, and the result is narrowed to the minimal fields
// the API layer needs. Missing or invalid sessions become 401 ApiErrors so
// every endpoint fails the same way.

import { unauthorized } from '@/lib/api/errors'
import { getAuth } from '@/lib/auth'

export type SessionUser = {
  id: string
  email: string
  name: string | null
}

export type SessionInfo = {
  id: string
  expiresAt: Date
}

export type SessionContext = {
  user: SessionUser
  session: SessionInfo
}

/**
 * Resolve the authenticated caller from a request, or throw a 401 ApiError.
 * The Better Auth instance is constructed lazily (see src/lib/auth), so this
 * is safe to call from any endpoint without import-time env requirements.
 */
export async function getSessionContext(request: Request): Promise<SessionContext> {
  const auth = getAuth()
  const result = await auth.api.getSession({ headers: request.headers })
  if (result === null || result === undefined) {
    throw unauthorized()
  }
  const { session, user } = result
  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name ?? null,
    },
    session: {
      id: session.id,
      expiresAt: session.expiresAt,
    },
  }
}
