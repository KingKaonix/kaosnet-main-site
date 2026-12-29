// Flywheel domain tables (plan §7 Phase 1).
//
// Entities (plan §7): leads, enrichment_events, audits, reports, proposals,
// clients, snapshots, nurture_jobs, metrics, alerts. Every row is scoped to
// an org via `account_id` (the tenancy `accounts` table). Conventions follow
// the scaffold: uuid primary keys, cascade on org delete, jsonb for flexible
// payloads, timestamptz audit columns, `<table>_<column>_idx` index names.
// Append-only entities (enrichment_events, snapshots, metrics) carry no
// updatedAt.
//
// Phase 1 ships the data model only; the Phase 2 API framework reads and
// writes these tables. The scaffold's `auditScopes` table is superseded by
// `audits` (the plan's entity name) and dropped by the Phase 1 migration;
// no application code referenced it.

import { pgTable, uuid, text, timestamp, integer, index, jsonb } from 'drizzle-orm/pg-core'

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

// Append-only log of lead enrichment runs (provider calls, score changes).
export const enrichmentEvents = pgTable(
  'enrichment_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(),
    provider: text('provider'),
    payload: jsonb('payload').default('{}'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('enrichment_events_account_id_idx').on(table.accountId),
    leadIdx: index('enrichment_events_lead_id_idx').on(table.leadId),
  }),
)

// An audit run against a lead for one product scope. Supersedes the
// scaffold's audit_scopes: `params` is the scope configuration, `results`
// the (nullable until complete) outcome.
export const audits = pgTable(
  'audits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    scopeType: text('scope_type').notNull(), // 'seo' | 'ai-chatbot' | 'scheduling' | 'template-generator'
    status: text('status').notNull().default('pending'),
    params: jsonb('params').default('{}'),
    results: jsonb('results'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('audits_account_id_idx').on(table.accountId),
    leadIdx: index('audits_lead_id_idx').on(table.leadId),
    scopeTypeIdx: index('audits_scope_type_idx').on(table.scopeType),
    statusIdx: index('audits_status_idx').on(table.status),
  }),
)

export const reports = pgTable(
  'reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    auditId: uuid('audit_id')
      .notNull()
      .references(() => audits.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    status: text('status').notNull().default('draft'),
    content: jsonb('content').default('{}'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('reports_account_id_idx').on(table.accountId),
    auditIdx: index('reports_audit_id_idx').on(table.auditId),
  }),
)

// A commercial offer. Lead/audit links are optional: proposals can be
// drafted straight from a report or relationship, and survive deletion of
// their origin rows (set null / cascade per column).
export const proposals = pgTable(
  'proposals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    leadId: uuid('lead_id').references(() => leads.id, { onDelete: 'cascade' }),
    auditId: uuid('audit_id').references(() => audits.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    status: text('status').notNull().default('draft'),
    terms: jsonb('terms').default('{}'),
    validUntil: timestamp('valid_until', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('proposals_account_id_idx').on(table.accountId),
    leadIdx: index('proposals_lead_id_idx').on(table.leadId),
  }),
)

// A won deal. `leadId` records the lead this client converted from
// (set null if the lead row is deleted; the client relationship stands).
export const clients = pgTable(
  'clients',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    contactEmail: text('contact_email'),
    website: text('website'),
    leadId: uuid('lead_id').references(() => leads.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('clients_account_id_idx').on(table.accountId),
    leadIdx: index('clients_lead_id_idx').on(table.leadId),
  }),
)

// Append-only point-in-time captures of an entity's state (audit results,
// site scans, metric sets) for before/after comparison. `entityId` is a
// plain uuid: snapshots outlive the entity types they reference.
export const snapshots = pgTable(
  'snapshots',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    entityType: text('entity_type').notNull(), // 'audit' | 'site' | 'metrics' | ...
    entityId: uuid('entity_id').notNull(),
    data: jsonb('data').default('{}'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    entityIdx: index('snapshots_account_entity_idx').on(
      table.accountId,
      table.entityType,
      table.entityId,
    ),
  }),
)

// Domain-level nurture scheduling (sequence steps for a lead). Distinct from
// the generic durable jobs queue (./jobs): these rows describe *what* nurture
// work is due; workers enqueue/execute the actual queue jobs against them.
// `status` + `scheduledFor` mirror the jobs queue claim pattern.
export const nurtureJobs = pgTable(
  'nurture_jobs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    leadId: uuid('lead_id')
      .notNull()
      .references(() => leads.id, { onDelete: 'cascade' }),
    jobType: text('job_type').notNull(),
    scheduledFor: timestamp('scheduled_for', { withTimezone: true }).notNull(),
    status: text('status').notNull().default('pending'),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    dueIdx: index('nurture_jobs_due_idx').on(table.status, table.scheduledFor),
    leadIdx: index('nurture_jobs_lead_id_idx').on(table.leadId),
  }),
)

// Append-only flywheel metric time series (per org, per metric name).
// `value` is jsonb so counts, rates and breakdowns share one table.
export const metrics = pgTable(
  'metrics',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    value: jsonb('value').notNull().default('{}'),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    nameRecordedIdx: index('metrics_account_name_recorded_idx').on(
      table.accountId,
      table.name,
      table.recordedAt,
    ),
  }),
)

// Flywheel alerts (hot lead, audit complete, proposal accepted, ...).
// `resolvedAt` null = open; org dashboards query open alerts via the
// composite (account, resolved) index.
export const alerts = pgTable(
  'alerts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    leadId: uuid('lead_id').references(() => leads.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    severity: text('severity').notNull().default('info'),
    message: text('message').notNull(),
    data: jsonb('data').default('{}'),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    openIdx: index('alerts_account_resolved_idx').on(table.accountId, table.resolvedAt),
    leadIdx: index('alerts_lead_id_idx').on(table.leadId),
  }),
)
