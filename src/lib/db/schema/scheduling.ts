// Native scheduling / booking tables (plan §7 Phase 3, in-house — no
// Cal.com). The scheduling plugin (src/lib/plugins/scheduling) owns these.
//
// Conventions follow the scaffold: uuid primary keys, cascade on org delete,
// timestamptz audit columns, `<table>_<column>_idx` index names. Bookings
// snapshot the service duration so history survives service edits; the
// service FK is `restrict` so a service with bookings is deactivated, never
// deleted. Availability rows are weekly recurring windows per service
// (weekday 0 = Sunday).

import { pgTable, uuid, text, timestamp, integer, boolean, index, time } from 'drizzle-orm/pg-core'

import { accounts } from './identity'
import { leads } from './flywheel'

export const schedulingServices = pgTable(
  'scheduling_services',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description'),
    durationMinutes: integer('duration_minutes').notNull().default(30),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('scheduling_services_account_id_idx').on(table.accountId),
    activeIdx: index('scheduling_services_active_idx').on(table.accountId, table.isActive),
  }),
)

export const schedulingAvailability = pgTable(
  'scheduling_availability',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    serviceId: uuid('service_id')
      .notNull()
      .references(() => schedulingServices.id, { onDelete: 'cascade' }),
    // 0 = Sunday .. 6 = Saturday (JS Date.getDay convention).
    weekday: integer('weekday').notNull(),
    startTime: time('start_time').notNull(),
    endTime: time('end_time').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('scheduling_availability_account_id_idx').on(table.accountId),
    serviceIdx: index('scheduling_availability_service_id_idx').on(table.serviceId),
  }),
)

export const schedulingBookings = pgTable(
  'scheduling_bookings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    // Restrict: a service with bookings is deactivated, not deleted.
    serviceId: uuid('service_id')
      .notNull()
      .references(() => schedulingServices.id, { onDelete: 'restrict' }),
    // Optional lead linkage (booking from a captured lead); survives lead
    // deletion via set null.
    leadId: uuid('lead_id').references(() => leads.id, { onDelete: 'set null' }),
    visitorName: text('visitor_name').notNull(),
    visitorEmail: text('visitor_email').notNull(),
    visitorPhone: text('visitor_phone'),
    scheduledAt: timestamp('scheduled_at', { withTimezone: true }).notNull(),
    // Snapshot of the service duration at booking time.
    durationMinutes: integer('duration_minutes').notNull(),
    // 'pending' | 'confirmed' | 'cancelled' | 'completed'
    status: text('status').notNull().default('pending'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('scheduling_bookings_account_id_idx').on(table.accountId),
    // Conflict detection: service + time window lookups.
    serviceTimeIdx: index('scheduling_bookings_service_time_idx').on(
      table.serviceId,
      table.scheduledAt,
    ),
    statusIdx: index('scheduling_bookings_status_idx').on(table.accountId, table.status),
  }),
)
