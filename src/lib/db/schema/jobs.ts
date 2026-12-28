// Jobs domain tables (Phase 1).
// Background job queue, job runs, and audit job results.

import { pgTable, uuid, text, timestamp, index, jsonb, integer } from 'drizzle-orm/pg-core'

import { accounts } from './identity'

export const jobs = pgTable(
  'jobs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    type: text('type').notNull(), // 'audit' | 'embed' | 'template-generate' | 'email-nurture'
    status: text('status').notNull().default('pending'), // pending | running | completed | failed | cancelled
    payload: jsonb('payload').default('{}'),
    result: jsonb('result').default('{}'),
    error: text('error'),
    attempts: integer('attempts').notNull().default(0),
    maxAttempts: integer('max_attempts').notNull().default(3),
    scheduledAt: timestamp('scheduled_at', { withTimezone: true }).notNull().defaultNow(),
    startedAt: timestamp('started_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('jobs_account_id_idx').on(table.accountId),
    typeIdx: index('jobs_type_idx').on(table.type),
    statusIdx: index('jobs_status_idx').on(table.status),
    scheduledIdx: index('jobs_scheduled_at_idx').on(table.scheduledAt),
  }),
)

export const jobRuns = pgTable(
  'job_runs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    jobId: uuid('job_id')
      .notNull()
      .references(() => jobs.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('running'),
    output: jsonb('output').default('{}'),
    error: text('error'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    jobIdx: index('job_runs_job_id_idx').on(table.jobId),
  }),
)
