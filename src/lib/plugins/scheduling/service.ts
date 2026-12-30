// Native scheduling / booking service (plan §7 Phase 3, in-house).
//
// Slot math is pure and unit-tested; the DB layer stays thin. Times are
// interpreted as UTC wall-clock: availability windows store naive HH:MM
// times, bookings carry full timestamptz. (Org-level timezone configuration
// is a Phase 4 white-label concern per the plan; until then UTC keeps the
// contract unambiguous.)
//
// Booking rules enforced on create:
//   - the service exists, is active, and belongs to the org
//   - scheduledAt is in the future
//   - the requested window [scheduledAt, +duration) fits an availability
//     window on the matching weekday
//   - no overlapping pending/confirmed booking for the same service

import { and, eq, gt, inArray, or } from 'drizzle-orm'

import { badRequest, conflict, notFound } from '@/lib/api/errors'
import { db } from '@/lib/db/index'
import {
  schedulingAvailability,
  schedulingBookings,
  schedulingServices,
} from '@/lib/db/schema/scheduling'
import { alerts } from '@/lib/db/schema/flywheel'

export type AvailabilityWindow = {
  id: string
  serviceId: string
  // 0 = Sunday .. 6 = Saturday (JS Date.getDay convention).
  weekday: number
  // 'HH:MM:SS' UTC wall-clock, as stored by Postgres time columns.
  startTime: string
  endTime: string
}

export type ServiceSummary = {
  id: string
  name: string
  description: string | null
  durationMinutes: number
  availability: AvailabilityWindow[]
}

export type Slot = { start: string; end: string }

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map((part) => Number.parseInt(part, 10))
  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return 0
  }
  return hours * 60 + minutes
}

/**
 * Pure slot computation: for each day in [from, from + days), walk the
 * availability windows for that weekday and emit duration-length candidate
 * starts, dropping any already in the past or overlapping a blocked booking.
 */
export function computeSlots(input: {
  windows: AvailabilityWindow[]
  durationMinutes: number
  bookings: Array<{ scheduledAt: Date; durationMinutes: number }>
  from: Date
  days?: number
}): Slot[] {
  const days = input.days ?? 14
  const duration = input.durationMinutes
  if (duration <= 0) return []

  const slots: Slot[] = []
  for (let dayOffset = 0; dayOffset < days; dayOffset += 1) {
    const day = new Date(input.from)
    day.setUTCFullYear(input.from.getUTCFullYear())
    day.setUTCMonth(input.from.getUTCMonth())
    day.setUTCDate(input.from.getUTCDate() + dayOffset)
    day.setUTCHours(0, 0, 0, 0)
    const weekday = day.getUTCDay()
    const dayWindows = input.windows.filter((window) => window.weekday === weekday)
    if (dayWindows.length === 0) continue

    for (const window of dayWindows) {
      const windowStart = timeToMinutes(window.startTime)
      const windowEnd = timeToMinutes(window.endTime)
      for (let minute = windowStart; minute + duration <= windowEnd; minute += duration) {
        const start = new Date(day)
        start.setUTCMinutes(start.getUTCMinutes() + minute)
        const end = new Date(start)
        end.setUTCMinutes(end.getUTCMinutes() + duration)
        // Never offer slots that already started (createBooking rejects them
        // too; listing them would show visitors unbookable options).
        if (start.getTime() <= input.from.getTime()) continue
        const overlaps = input.bookings.some((booking) => {
          const bookingEnd = new Date(booking.scheduledAt)
          bookingEnd.setUTCMinutes(bookingEnd.getUTCMinutes() + booking.durationMinutes)
          return start < bookingEnd && end > booking.scheduledAt
        })
        if (!overlaps) {
          slots.push({ start: start.toISOString(), end: end.toISOString() })
        }
      }
    }
  }
  return slots.sort((a, b) => a.start.localeCompare(b.start))
}

/** True when [start, end) overlaps any blocked booking window. */
export function overlapsBooking(
  bookings: Array<{ scheduledAt: Date; durationMinutes: number }>,
  start: Date,
  end: Date,
): boolean {
  return bookings.some((booking) => {
    const bookingEnd = new Date(booking.scheduledAt)
    bookingEnd.setUTCMinutes(bookingEnd.getUTCMinutes() + booking.durationMinutes)
    return start < bookingEnd && end > booking.scheduledAt
  })
}

/** Load the org's active services with their availability windows. */
export async function listCatalog(orgId: string): Promise<ServiceSummary[]> {
  const services = await db
    .select()
    .from(schedulingServices)
    .where(and(eq(schedulingServices.accountId, orgId), eq(schedulingServices.isActive, true)))
    .orderBy(schedulingServices.name)
  if (services.length === 0) return []

  const windows = await db
    .select()
    .from(schedulingAvailability)
    .where(
      and(
        eq(schedulingAvailability.accountId, orgId),
        inArray(
          schedulingAvailability.serviceId,
          services.map((service) => service.id),
        ),
      ),
    )
    .orderBy(schedulingAvailability.weekday, schedulingAvailability.startTime)

  return services.map((service) => ({
    id: service.id,
    name: service.name,
    description: service.description,
    durationMinutes: service.durationMinutes,
    availability: windows
      .filter((window) => window.serviceId === service.id)
      .map((window) => ({
        id: window.id,
        serviceId: window.serviceId,
        weekday: window.weekday,
        startTime: window.startTime,
        endTime: window.endTime,
      })),
  }))
}

/** Open slots for one service over the next `days` days (default 14). */
export async function getServiceSlots(
  orgId: string,
  serviceId: string,
  days = 14,
): Promise<{ service: ServiceSummary; slots: Slot[] }> {
  const catalog = await listCatalog(orgId)
  const service = catalog.find((entry) => entry.id === serviceId)
  if (service === undefined) {
    throw notFound('Unknown service')
  }
  const bookings = await db
    .select({
      scheduledAt: schedulingBookings.scheduledAt,
      durationMinutes: schedulingBookings.durationMinutes,
    })
    .from(schedulingBookings)
    .where(
      and(
        eq(schedulingBookings.serviceId, serviceId),
        gt(schedulingBookings.scheduledAt, new Date()),
        or(eq(schedulingBookings.status, 'pending'), eq(schedulingBookings.status, 'confirmed')),
      ),
    )
  return {
    service,
    slots: computeSlots({
      windows: service.availability,
      durationMinutes: service.durationMinutes,
      bookings,
      from: new Date(),
      days,
    }),
  }
}

export type CreateBookingInput = {
  orgId: string
  serviceId: string
  visitorName: string
  visitorEmail: string
  visitorPhone?: string
  scheduledAt: string
  notes?: string
  leadId?: string
}

/**
 * Validate and create a booking. Returns the stored row id + the computed
 * end time. Raises ApiErrors for every rule violation (400/404/409).
 */
export async function createBooking(input: CreateBookingInput): Promise<{
  id: string
  startsAt: string
  endsAt: string
}> {
  const services = await db
    .select()
    .from(schedulingServices)
    .where(
      and(
        eq(schedulingServices.id, input.serviceId),
        eq(schedulingServices.accountId, input.orgId),
        eq(schedulingServices.isActive, true),
      ),
    )
    .limit(1)
  const service = services[0]
  if (service === undefined) {
    throw notFound('Unknown service')
  }

  const start = new Date(input.scheduledAt)
  if (Number.isNaN(start.getTime())) {
    throw badRequest('"scheduledAt" must be an ISO timestamp')
  }
  if (start.getTime() <= Date.now()) {
    throw badRequest('"scheduledAt" must be in the future')
  }
  const duration = service.durationMinutes
  const end = new Date(start)
  end.setUTCMinutes(end.getUTCMinutes() + duration)

  // The requested window must fit an availability window on its weekday.
  const windows = await db
    .select()
    .from(schedulingAvailability)
    .where(eq(schedulingAvailability.serviceId, service.id))
  const weekday = start.getUTCDay()
  const startMinutes = start.getUTCHours() * 60 + start.getUTCMinutes()
  const endMinutes = end.getUTCHours() * 60 + end.getUTCMinutes()
  const fitsWindow = windows.some((window) => {
    if (window.weekday !== weekday) return false
    return (
      timeToMinutes(window.startTime) <= startMinutes && endMinutes <= timeToMinutes(window.endTime)
    )
  })
  if (!fitsWindow) {
    throw badRequest('The requested time is outside the service availability window')
  }

  const existing = await db
    .select({
      scheduledAt: schedulingBookings.scheduledAt,
      durationMinutes: schedulingBookings.durationMinutes,
    })
    .from(schedulingBookings)
    .where(
      and(
        eq(schedulingBookings.serviceId, service.id),
        gt(schedulingBookings.scheduledAt, new Date(start.getTime() - 24 * 60 * 60 * 1000)),
        or(eq(schedulingBookings.status, 'pending'), eq(schedulingBookings.status, 'confirmed')),
      ),
    )
  if (overlapsBooking(existing, start, end)) {
    throw conflict('That time slot has just been booked. Please choose another.')
  }

  const inserted = await db
    .insert(schedulingBookings)
    .values({
      accountId: input.orgId,
      serviceId: service.id,
      leadId: input.leadId ?? null,
      visitorName: input.visitorName,
      visitorEmail: input.visitorEmail,
      visitorPhone: input.visitorPhone ?? null,
      scheduledAt: start,
      durationMinutes: duration,
      notes: input.notes ?? null,
    })
    .returning({ id: schedulingBookings.id })

  // Flywheel alert so the org dashboard surfaces the new request.
  await db.insert(alerts).values({
    accountId: input.orgId,
    leadId: input.leadId ?? null,
    type: 'booking_request',
    severity: 'info',
    message: `Booking request: ${input.visitorName} (${input.visitorEmail}) for ${service.name} at ${start.toISOString()}`,
    data: {
      serviceId: service.id,
      serviceName: service.name,
      scheduledAt: start.toISOString(),
      visitorEmail: input.visitorEmail,
    },
  })

  return { id: inserted[0].id, startsAt: start.toISOString(), endsAt: end.toISOString() }
}

/** Org booking list (newest scheduled first), optionally filtered by status. */
export async function listBookings(
  orgId: string,
  options?: { status?: string; leadId?: string },
): Promise<
  Array<{
    id: string
    serviceId: string
    serviceName: string
    leadId: string | null
    visitorName: string
    visitorEmail: string
    visitorPhone: string | null
    scheduledAt: Date
    durationMinutes: number
    status: string
    notes: string | null
    createdAt: Date
  }>
> {
  const rows = await db
    .select({
      id: schedulingBookings.id,
      serviceId: schedulingBookings.serviceId,
      serviceName: schedulingServices.name,
      leadId: schedulingBookings.leadId,
      visitorName: schedulingBookings.visitorName,
      visitorEmail: schedulingBookings.visitorEmail,
      visitorPhone: schedulingBookings.visitorPhone,
      scheduledAt: schedulingBookings.scheduledAt,
      durationMinutes: schedulingBookings.durationMinutes,
      status: schedulingBookings.status,
      notes: schedulingBookings.notes,
      createdAt: schedulingBookings.createdAt,
    })
    .from(schedulingBookings)
    .innerJoin(schedulingServices, eq(schedulingBookings.serviceId, schedulingServices.id))
    .where(
      and(
        eq(schedulingBookings.accountId, orgId),
        options?.status === undefined ? undefined : eq(schedulingBookings.status, options.status),
        options?.leadId === undefined ? undefined : eq(schedulingBookings.leadId, options.leadId),
      ),
    )
    .orderBy(schedulingBookings.scheduledAt)
  return rows
}

export type ServiceInput = {
  name: string
  description?: string
  durationMinutes?: number
  isActive?: boolean
}

/** Member-side service management. */
export const serviceAdmin = {
  async list(orgId: string): Promise<Array<typeof schedulingServices.$inferSelect>> {
    return db
      .select()
      .from(schedulingServices)
      .where(eq(schedulingServices.accountId, orgId))
      .orderBy(schedulingServices.name)
  },

  async create(orgId: string, input: ServiceInput): Promise<{ id: string }> {
    const inserted = await db
      .insert(schedulingServices)
      .values({
        accountId: orgId,
        name: input.name,
        description: input.description ?? null,
        durationMinutes: input.durationMinutes ?? 30,
        isActive: input.isActive ?? true,
      })
      .returning({ id: schedulingServices.id })
    return { id: inserted[0].id }
  },

  async update(orgId: string, serviceId: string, input: Partial<ServiceInput>): Promise<void> {
    const updates: Partial<typeof schedulingServices.$inferInsert> = { updatedAt: new Date() }
    if (input.name !== undefined) updates.name = input.name
    if (input.description !== undefined) updates.description = input.description
    if (input.durationMinutes !== undefined) updates.durationMinutes = input.durationMinutes
    if (input.isActive !== undefined) updates.isActive = input.isActive
    const updated = await db
      .update(schedulingServices)
      .set(updates)
      .where(and(eq(schedulingServices.id, serviceId), eq(schedulingServices.accountId, orgId)))
      .returning({ id: schedulingServices.id })
    if (updated.length === 0) {
      throw notFound('Unknown service')
    }
  },

  /** Deactivate rather than delete: bookings reference services (restrict). */
  async deactivate(orgId: string, serviceId: string): Promise<void> {
    const bookings = await db
      .select({ id: schedulingBookings.id })
      .from(schedulingBookings)
      .where(
        and(
          eq(schedulingBookings.serviceId, serviceId),
          eq(schedulingBookings.status, 'pending'),
          gt(schedulingBookings.scheduledAt, new Date()),
        ),
      )
      .limit(1)
    if (bookings.length > 0) {
      throw conflict(
        'This service has upcoming bookings. Cancel them or complete them before deactivating.',
      )
    }
    await serviceAdmin.update(orgId, serviceId, { isActive: false })
  },
}

export type AvailabilityInput = {
  serviceId: string
  weekday: number
  startTime: string
  endTime: string
}

/** Member-side availability management. */
export const availabilityAdmin = {
  async list(orgId: string, serviceId?: string): Promise<AvailabilityWindow[]> {
    const rows = await db
      .select()
      .from(schedulingAvailability)
      .where(
        and(
          eq(schedulingAvailability.accountId, orgId),
          serviceId === undefined ? undefined : eq(schedulingAvailability.serviceId, serviceId),
        ),
      )
      .orderBy(schedulingAvailability.weekday, schedulingAvailability.startTime)
    return rows.map((row) => ({
      id: row.id,
      serviceId: row.serviceId,
      weekday: row.weekday,
      startTime: row.startTime,
      endTime: row.endTime,
    }))
  },

  async create(orgId: string, input: AvailabilityInput): Promise<{ id: string }> {
    if (!Number.isInteger(input.weekday) || input.weekday < 0 || input.weekday > 6) {
      throw badRequest('"weekday" must be an integer 0 (Sunday) through 6 (Saturday)')
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(input.startTime)) {
      throw badRequest('"startTime" must be HH:MM or HH:MM:SS (UTC)')
    }
    if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(input.endTime)) {
      throw badRequest('"endTime" must be HH:MM or HH:MM:SS (UTC)')
    }
    if (timeToMinutes(input.endTime) <= timeToMinutes(input.startTime)) {
      throw badRequest('"endTime" must be after "startTime"')
    }
    const services = await db
      .select({ id: schedulingServices.id })
      .from(schedulingServices)
      .where(
        and(eq(schedulingServices.id, input.serviceId), eq(schedulingServices.accountId, orgId)),
      )
      .limit(1)
    if (services.length === 0) {
      throw notFound('Unknown service')
    }
    const inserted = await db
      .insert(schedulingAvailability)
      .values({
        accountId: orgId,
        serviceId: input.serviceId,
        weekday: input.weekday,
        startTime: input.startTime,
        endTime: input.endTime,
      })
      .returning({ id: schedulingAvailability.id })
    return { id: inserted[0].id }
  },

  async remove(orgId: string, windowId: string): Promise<void> {
    const removed = await db
      .delete(schedulingAvailability)
      .where(
        and(eq(schedulingAvailability.id, windowId), eq(schedulingAvailability.accountId, orgId)),
      )
      .returning({ id: schedulingAvailability.id })
    if (removed.length === 0) {
      throw notFound('Unknown availability window')
    }
  },
}

/** Booking status transitions (member side): confirm / cancel / complete. */
export async function setBookingStatus(
  orgId: string,
  bookingId: string,
  status: 'confirmed' | 'cancelled' | 'completed',
): Promise<void> {
  // pending → confirmed/cancelled/completed; confirmed → cancelled/completed.
  // Cancelled and completed are terminal (no revival, no re-closing).
  const updated = await db
    .update(schedulingBookings)
    .set({ status, updatedAt: new Date() })
    .where(
      and(
        eq(schedulingBookings.id, bookingId),
        eq(schedulingBookings.accountId, orgId),
        or(eq(schedulingBookings.status, 'pending'), eq(schedulingBookings.status, 'confirmed')),
      ),
    )
    .returning({ id: schedulingBookings.id })
  if (updated.length === 0) {
    throw notFound('Unknown booking')
  }
}
