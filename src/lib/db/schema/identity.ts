// Identity domain tables (plan §7 Phase 0 + Phase 1).
//
// `accounts` is the org (tenant) table for the tenancy model ("Orgs + members
// + roles"). Better Auth's own models (user, session, account, verification)
// live in ./auth.ts; the singular `account` table there is Better Auth's
// credential model and is unrelated to these orgs. Domain tables (flywheel,
// products, billing, jobs) scope rows to orgs via `account_id`.
//
// Phase 1 adds the tenancy entities: `roles` (global canonical role
// definitions mirroring src/lib/tenancy/roles.ts defaultRoles()), `members`
// (one membership per user per org) and `invitations` (org-scoped, token +
// expiry). Phase 2 (API framework) wires the tenancy libs onto these tables;
// until then src/lib/tenancy/members.ts uses the user.accountId stopgap.

import { pgTable, uuid, text, timestamp, boolean, index, jsonb, unique } from 'drizzle-orm/pg-core'

import { user } from './auth'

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

// Global canonical role definitions. `name` holds the Role union from
// src/lib/tenancy/roles.ts ('owner' | 'admin' | 'member'); `permissions`
// mirrors that module's defaultRoles() so DB-driven checks can eventually
// replace the code-side defaults (and Phase 4 org-level customization can
// extend this without a schema change). Not org-scoped: the hierarchy is
// fixed app-wide.
export const roles = pgTable(
  'roles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull().unique(),
    permissions: jsonb('permissions').default('[]'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    nameIdx: index('roles_name_idx').on(table.name),
  }),
)

// Org membership: one row per (org, user). `user_id` references Better
// Auth's text-keyed user table; `role_id` references a canonical role and
// is restrict-deleted so a role in use cannot vanish under members.
export const members = pgTable(
  'members',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    roleId: uuid('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('members_account_id_idx').on(table.accountId),
    userIdx: index('members_user_id_idx').on(table.userId),
    accountUserUnique: unique('members_account_id_user_id_unique').on(
      table.accountId,
      table.userId,
    ),
  }),
)

// Org-scoped seat invitations. `token` is the opaque accept link credential
// (delivered out-of-band; Better Auth owns identity, this owns the seat);
// `acceptedAt` marks consumption, `expiresAt` bounds validity.
export const invitations = pgTable(
  'invitations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    roleId: uuid('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'restrict' }),
    token: text('token').notNull().unique(),
    invitedByUserId: text('invited_by_user_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('invitations_account_id_idx').on(table.accountId),
    emailIdx: index('invitations_email_idx').on(table.email),
  }),
)
