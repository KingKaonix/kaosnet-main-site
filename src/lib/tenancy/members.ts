import { and, eq } from 'drizzle-orm'

import { db } from '@/lib/db/index'
import { user } from '@/lib/db/schema/auth'
import { accounts } from '@/lib/db/schema/identity'
import type { Role } from '@/lib/tenancy/roles'

export type { Role }

// The auth schema has no role column yet (members/invitations/roles land in
// Phase 1), so member reads default to the lowest privilege.
export type Member = {
  orgId: string
  userId: string
  role: Role
}

export async function addMember(orgId: string, userId: string, role: Role): Promise<Member> {
  const orgs = await db.select().from(accounts).where(eq(accounts.id, orgId)).limit(1)
  if (orgs.length === 0) {
    throw new Error(`Org ${orgId} not found`)
  }
  const userRows = await db.select().from(user).where(eq(user.id, userId)).limit(1)
  if (userRows.length === 0) {
    throw new Error(`User ${userId} not found`)
  }
  await db.update(user).set({ accountId: orgId }).where(eq(user.id, userId))
  return { orgId, userId, role }
}

export async function getMember(orgId: string, userId: string): Promise<Member | undefined> {
  const rows = await db
    .select()
    .from(user)
    .where(and(eq(user.accountId, orgId), eq(user.id, userId)))
    .limit(1)
  if (rows.length === 0) {
    return undefined
  }
  return { orgId, userId: rows[0].id, role: 'member' }
}

export async function listMembers(orgId: string): Promise<Member[]> {
  const orgs = await db.select().from(accounts).where(eq(accounts.id, orgId)).limit(1)
  if (orgs.length === 0) {
    throw new Error(`Org ${orgId} not found`)
  }
  const members = await db.select().from(user).where(eq(user.accountId, orgId))
  return members.map((member) => ({ orgId, userId: member.id, role: 'member' }))
}

export async function removeMember(orgId: string, userId: string): Promise<void> {
  const member = await getMember(orgId, userId)
  if (!member) {
    throw new Error(`User ${userId} is not a member of org ${orgId}`)
  }
  await db.update(user).set({ accountId: null }).where(eq(user.id, userId))
}