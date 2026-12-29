// Org membership operations (plan §7 Phase 1 tables, wired in Phase 2).
//
// Phase 0/1 used the `user.accountId` stopgap because the tenancy tables did
// not exist yet. Phase 1 added the canonical `members`/`roles` tables; this
// module now reads and writes those. `user.accountId` remains a nullable
// Better Auth convenience field but is no longer the source of truth.
//
// The `roles` table holds the global canonical role definitions (one row per
// Role union member, permissions mirroring defaultRoles()). ensureRoles()
// seeds them idempotently so a fresh database can accept memberships without
// a separate seed step.

import { and, eq } from 'drizzle-orm'

import { db } from '@/lib/db/index'
import { user } from '@/lib/db/schema/auth'
import { accounts, members, roles } from '@/lib/db/schema/identity'
import { defaultRoles, isRole } from '@/lib/tenancy/roles'
import type { Role } from '@/lib/tenancy/roles'

export type { Role }

export type Member = {
  orgId: string
  userId: string
  role: Role
}

export type Membership = Member & {
  orgName: string
  orgSlug: string
}

/**
 * Seed the canonical roles (owner/admin/member) if they are missing. Safe to
 * call on every membership mutation: inserts use the unique name column as
 * the conflict target, so concurrent callers converge on the same rows.
 */
export async function ensureRoles(): Promise<void> {
  const existing = await db.select({ name: roles.name }).from(roles)
  const have = new Set(existing.map((row) => row.name))
  const missing = Object.entries(defaultRoles())
    .filter(([name]) => !have.has(name))
    .map(([name, permissions]) => ({ name, permissions }))
  if (missing.length === 0) return
  // One multi-row insert: the unique name column is the conflict target, so
  // concurrent seeders converge on the same rows without a loop of awaits.
  await db.insert(roles).values(missing).onConflictDoNothing({ target: roles.name })
}

async function resolveRoleId(role: Role): Promise<string> {
  const rows = await db.select({ id: roles.id }).from(roles).where(eq(roles.name, role)).limit(1)
  if (rows.length === 0) {
    throw new Error(`Canonical role "${role}" is not seeded; call ensureRoles() first`)
  }
  return rows[0].id
}

async function requireOrg(orgId: string): Promise<void> {
  const rows = await db
    .select({ id: accounts.id })
    .from(accounts)
    .where(eq(accounts.id, orgId))
    .limit(1)
  if (rows.length === 0) {
    throw new Error(`Org ${orgId} not found`)
  }
}

async function requireUser(userId: string): Promise<void> {
  // Membership FKs reference Better Auth's user table; the insert would fail
  // anyway, but a clear error here beats an opaque FK violation.
  const rows = await db.select({ id: user.id }).from(user).where(eq(user.id, userId)).limit(1)
  if (rows.length === 0) {
    throw new Error(`User ${userId} not found`)
  }
}

export async function addMember(orgId: string, userId: string, role: Role): Promise<Member> {
  await requireOrg(orgId)
  await requireUser(userId)
  await ensureRoles()
  const roleId = await resolveRoleId(role)
  await db
    .insert(members)
    .values({ accountId: orgId, userId, roleId })
    .onConflictDoUpdate({
      target: [members.accountId, members.userId],
      set: { roleId, updatedAt: new Date() },
    })
  return { orgId, userId, role }
}

export async function getMember(orgId: string, userId: string): Promise<Member | undefined> {
  const rows = await db
    .select({
      orgId: members.accountId,
      userId: members.userId,
      role: roles.name,
    })
    .from(members)
    .innerJoin(roles, eq(members.roleId, roles.id))
    .where(and(eq(members.accountId, orgId), eq(members.userId, userId)))
    .limit(1)
  if (rows.length === 0) return undefined
  const row = rows[0]
  if (!isRole(row.role)) {
    throw new Error(`Member ${userId} has non-canonical role "${row.role}"`)
  }
  return { orgId: row.orgId, userId: row.userId, role: row.role }
}

export async function listMembers(orgId: string): Promise<Member[]> {
  await requireOrg(orgId)
  const rows = await db
    .select({
      orgId: members.accountId,
      userId: members.userId,
      role: roles.name,
    })
    .from(members)
    .innerJoin(roles, eq(members.roleId, roles.id))
    .where(eq(members.accountId, orgId))
  const result: Member[] = []
  for (const row of rows) {
    if (!isRole(row.role)) {
      throw new Error(`Member ${row.userId} has non-canonical role "${row.role}"`)
    }
    result.push({ orgId: row.orgId, userId: row.userId, role: row.role })
  }
  return result
}

/** All orgs the user belongs to, with org display fields (API /me endpoint). */
export async function listMemberships(userId: string): Promise<Membership[]> {
  const rows = await db
    .select({
      orgId: members.accountId,
      userId: members.userId,
      role: roles.name,
      orgName: accounts.name,
      orgSlug: accounts.slug,
    })
    .from(members)
    .innerJoin(roles, eq(members.roleId, roles.id))
    .innerJoin(accounts, eq(members.accountId, accounts.id))
    .where(eq(members.userId, userId))
  const result: Membership[] = []
  for (const row of rows) {
    if (!isRole(row.role)) {
      throw new Error(`Member ${row.userId} has non-canonical role "${row.role}"`)
    }
    result.push({
      orgId: row.orgId,
      userId: row.userId,
      role: row.role,
      orgName: row.orgName,
      orgSlug: row.orgSlug,
    })
  }
  return result
}

export async function removeMember(orgId: string, userId: string): Promise<void> {
  const member = await getMember(orgId, userId)
  if (!member) {
    throw new Error(`User ${userId} is not a member of org ${orgId}`)
  }
  await db.delete(members).where(and(eq(members.accountId, orgId), eq(members.userId, userId)))
}
