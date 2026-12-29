// GET /api/v1/me: the authenticated caller (plan §7 Phase 2 authenticated
// API). Proves the session → membership binding end to end: Better Auth
// session cookie → user → org memberships with roles.

import type { RequestHandler } from '@sveltejs/kit'

import { jsonError, jsonOk } from '#lib/api/envelope'
import { getSessionContext } from '#lib/api/session'
import { listMemberships } from '#lib/tenancy/members'

export const GET: RequestHandler = async ({ request }) => {
  try {
    const { user, session } = await getSessionContext(request)
    const memberships = await listMemberships(user.id)
    return jsonOk({
      user,
      session: { expiresAt: session.expiresAt },
      memberships: memberships.map((membership) => ({
        orgId: membership.orgId,
        orgName: membership.orgName,
        orgSlug: membership.orgSlug,
        role: membership.role,
      })),
    })
  } catch (error) {
    return jsonError(error)
  }
}
