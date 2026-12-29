// Organization resolution for the versioned API (plan §7 Phase 2).
//
// Two entry points with different trust levels:
//   - requireOrgMember(): authenticated member endpoints. Resolves the Better
//     Auth session, then the caller's membership(s) in the org `members`
//     table. Optional orgId scopes to a specific membership.
//   - requireActiveOrg(): public visitor endpoints (the embeddable chat).
//     The org is identified by the request payload; only active orgs resolve,
//     and no user identity is involved.

import { and, eq } from 'drizzle-orm'

import { forbidden, notFound } from '@/lib/api/errors'
import { getSessionContext } from '@/lib/api/session'
import type { SessionContext, SessionUser } from '@/lib/api/session'
import { db } from '@/lib/db/index'
import { accounts } from '@/lib/db/schema/identity'
import { listMemberships } from '@/lib/tenancy/members'
import type { Membership, Role } from '@/lib/tenancy/members'

export type ActorContext = {
  user: SessionUser
  session: SessionContext['session']
  membership: Membership
  orgId: string
  role: Role
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** True for a canonical uuid string (all org FKs are uuid columns). */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value)
}

/**
 * Resolve an active org by id for public, visitor-facing endpoints. Unknown
 * or inactive orgs both answer 404 (do not leak org existence).
 */
export async function requireActiveOrg(
  orgId: string,
): Promise<{ id: string; name: string; slug: string }> {
  if (!isUuid(orgId)) {
    throw notFound('Unknown organization')
  }
  const rows = await db
    .select({ id: accounts.id, name: accounts.name, slug: accounts.slug })
    .from(accounts)
    .where(and(eq(accounts.id, orgId), eq(accounts.isActive, true)))
    .limit(1)
  if (rows.length === 0) {
    throw notFound('Unknown organization')
  }
  return rows[0]
}

/**
 * Resolve the authenticated caller and their org membership. When `orgId` is
 * supplied the caller must be a member of that org; otherwise their first
 * membership is used (users typically belong to exactly one org).
 */
export async function requireOrgMember(request: Request, orgId?: string): Promise<ActorContext> {
  const { user, session } = await getSessionContext(request)
  const memberships = await listMemberships(user.id)
  if (memberships.length === 0) {
    throw forbidden('This account has no organization membership')
  }
  const membership = orgId ? memberships.find((entry) => entry.orgId === orgId) : memberships[0]
  if (membership === undefined) {
    throw forbidden('Not a member of this organization')
  }
  return {
    user,
    session,
    membership,
    orgId: membership.orgId,
    role: membership.role,
  }
}
