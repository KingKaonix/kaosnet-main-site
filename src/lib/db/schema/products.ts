// Products domain tables (Phase 1).
// Product catalog, product instances per account, and feature flags.

import { pgTable, uuid, text, timestamp, boolean, index, jsonb } from 'drizzle-orm/pg-core'

import { accounts } from './identity'

export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    name: text('name').notNull(),
    type: text('type').notNull(), // 'ai-chatbot' | 'scheduling' | 'site-template-generator' | 'deep-seo-audit'
    config: jsonb('config').default('{}'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('products_account_id_idx').on(table.accountId),
    slugIdx: index('products_slug_idx').on(table.slug),
  }),
)
