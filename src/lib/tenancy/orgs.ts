import { eq } from 'drizzle-orm'

import { db } from '@/lib/db/index'
import { accounts } from '@/lib/db/schema/identity'

export type Org = typeof accounts.$inferSelect
export type NewOrg = typeof accounts.$inferInsert

export async function getOrg(slug: string): Promise<Org | undefined> {
  const [org] = await db.select().from(accounts).where(eq(accounts.slug, slug)).limit(1)
  return org
}

export async function getOrgById(id: string): Promise<Org | undefined> {
  const [org] = await db.select().from(accounts).where(eq(accounts.id, id)).limit(1)
  return org
}

export async function listOrgs(): Promise<Org[]> {
  return db.select().from(accounts)
}

export async function createOrg(data: NewOrg): Promise<Org> {
  const [org] = await db.insert(accounts).values(data).returning()
  return org
}

export async function updateOrg(id: string, data: Partial<NewOrg>): Promise<Org | undefined> {
  const [org] = await db
    .update(accounts)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(accounts.id, id))
    .returning()
  return org
}
