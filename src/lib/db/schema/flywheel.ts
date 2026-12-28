// Flywheel domain tables (Phase 1).
// Lead capture, audit scopes, lead scores, and flywheel stages.

import { pgTable, uuid, text, timestamp, index, jsonb } from 'drizzle-orm/pg-core'

import { accounts } from './identity'

export const leads = pgTable(
  'leads',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    name: text('name').notNull(),
    businessName: text('business_name').notNull(),
    county: text('county').notNull(),
    website: text('website'),
    source: text('source').notNull().default('organic'),
    status: text('status').notNull().default('new'),
    score: jsonb('score').default('{}'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('leads_account_id_idx').on(table.accountId),
    emailIdx: index('leads_email_idx').on(table.email),
    statusIdx: index('leads_status_idx').on(table.status),
  }),
)

export const auditScopes = pgTable(
  'audit_scopes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    scopeType: text('scope_type').notNull(), // 'seo' | 'ai-chatbot' | 'scheduling' | 'template-generator'
    status: text('status').notNull().default('pending'),
    config: jsonb('config').default('{}'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    leadIdx: index('audit_scopes_lead_id_idx').on(table.leadId),
    scopeTypeIdx: index('audit_scopes_scope_type_idx').on(table.scopeType),
  }),
)
