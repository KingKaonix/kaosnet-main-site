// Identity domain tables (plan §7 Phase 0).
//
// `accounts` is the org (tenant) table for the tenancy model ("Orgs + members
// + roles"). Better Auth's own models (user, session, account, verification)
// live in ./auth.ts; the singular `account` table there is Better Auth's
// credential model and is unrelated to these orgs. Domain tables (flywheel,
// products, billing, jobs) scope rows to orgs via `account_id`.

import { pgTable, uuid, text, timestamp, boolean, index } from 'drizzle-orm/pg-core'

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    slugIdx: index('accounts_slug_idx').on(table.slug),
  }),
)