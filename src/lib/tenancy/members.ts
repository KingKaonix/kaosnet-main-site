import { and, eq } from 'drizzle-orm'

import { db } from '@/lib/db/index'
import { accounts, users } from '@/lib/db/schema/identity'
import type { Role } from '@/lib/tenancy/roles'

export type { Role }

// The identity schema has no role column, so member reads default to the lowest privilege.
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
  const userRows = await db.select().from(users).where(eq(users.id, userId)).limit(1)
  if (userRows.length === 0) {
    throw new Error(`User ${userId} not found`)
  }
  await db.update(users).set({ accountId: orgId }).where(eq(users.id, userId))
  return { orgId, userId, role }
}

export async function getMember(orgId: string, userId: string): Promise<Member | undefined> {
  const rows = await db
    .select()
    .from(users)
    .where(and(eq(users.accountId, orgId), eq(users.id, userId)))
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
  const members = await db.select().from(users).where(eq(users.accountId, orgId))
  return members.map((member) => ({ orgId, userId: member.id, role: 'member' }))
}

export async function removeMember(orgId: string, userId: string): Promise<void> {
  const member = await getMember(orgId, userId)
  if (!member) {
    throw new Error(`User ${userId} is not a member of org ${orgId}`)
  }
  throw new Error('Removing a member requires a membership table; users.accountId is not null')
}
