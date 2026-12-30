import { describe, expect, it } from 'vitest'

import { computeSlots, overlapsBooking } from '@/lib/plugins/scheduling/service'
import type { AvailabilityWindow } from '@/lib/plugins/scheduling/service'

// A fixed Monday so weekday math is deterministic.
const MONDAY = new Date('2026-01-05T00:00:00.000Z')

function window(weekday: number, startTime: string, endTime: string): AvailabilityWindow {
  return { id: `w-${weekday}-${startTime}`, serviceId: 's1', weekday, startTime, endTime }
}

describe('computeSlots', () => {
  it('emits duration-length slots inside one window', () => {
    const slots = computeSlots({
      windows: [window(1, '09:00', '11:00')],
      durationMinutes: 30,
      bookings: [],
      from: MONDAY,
      days: 1,
    })
    // 09:00-11:00 at 30min steps = 4 slots on Monday only.
    expect(slots).toHaveLength(4)
    expect(slots[0]).toEqual({
      start: '2026-01-05T09:00:00.000Z',
      end: '2026-01-05T09:30:00.000Z',
    })
    expect(slots[3]).toEqual({
      start: '2026-01-05T10:30:00.000Z',
      end: '2026-01-05T11:00:00.000Z',
    })
  })

  it('only emits slots on days matching a window weekday', () => {
    const slots = computeSlots({
      windows: [window(1, '09:00', '10:00')],
      durationMinutes: 60,
      bookings: [],
      from: MONDAY,
      days: 7,
    })
    // Monday window only: exactly one slot across the whole week.
    expect(slots).toHaveLength(1)
    expect(slots[0].start).toBe('2026-01-05T09:00:00.000Z')
  })

  it('drops slots that overlap an existing booking', () => {
    const slots = computeSlots({
      windows: [window(1, '09:00', '11:00')],
      durationMinutes: 30,
      bookings: [{ scheduledAt: new Date('2026-01-05T09:30:00.000Z'), durationMinutes: 30 }],
      from: MONDAY,
      days: 1,
    })
    // 09:30-10:00 is taken: 09:00, 10:00, 10:30 remain.
    expect(slots).toHaveLength(3)
    expect(slots.map((slot) => slot.start)).toEqual([
      '2026-01-05T09:00:00.000Z',
      '2026-01-05T10:00:00.000Z',
      '2026-01-05T10:30:00.000Z',
    ])
  })

  it('keeps the slot before an existing booking and drops the overlapping one', () => {
    const slots = computeSlots({
      windows: [window(1, '09:00', '10:00')],
      durationMinutes: 30,
      bookings: [{ scheduledAt: new Date('2026-01-05T09:30:00.000Z'), durationMinutes: 30 }],
      from: MONDAY,
      days: 1,
    })
    // 09:00-09:30 stays (adjacent, not overlapping); 09:30-10:00 is taken.
    expect(slots.map((slot) => slot.start)).toEqual(['2026-01-05T09:00:00.000Z'])
  })

  it('handles windows crossing from one day into the next weekday list', () => {
    // Sunday window + Tuesday window over two weeks.
    const slots = computeSlots({
      windows: [window(0, '10:00', '11:00'), window(2, '14:00', '15:00')],
      durationMinutes: 60,
      bookings: [],
      from: MONDAY,
      days: 14,
    })
    // 14 days from Mon Jan 5 covers Jan 5-18: Tuesdays Jan 6, Jan 13 and
    // Sundays Jan 11, Jan 18 → four one-hour slots.
    expect(slots).toHaveLength(4)
    expect(slots[0].start).toBe('2026-01-06T14:00:00.000Z')
    expect(slots[3].start).toBe('2026-01-18T10:00:00.000Z')
  })

  it('drops slots that already started before `from`', () => {
    // from = Monday 10:15 inside a 09:00-11:00 window at 30min steps:
    // 09:00, 09:30 and 10:00 are past; 10:30 remains.
    const slots = computeSlots({
      windows: [window(1, '09:00', '11:00')],
      durationMinutes: 30,
      bookings: [],
      from: new Date('2026-01-05T10:15:00.000Z'),
      days: 1,
    })
    expect(slots.map((slot) => slot.start)).toEqual(['2026-01-05T10:30:00.000Z'])
  })

  it('returns nothing for a zero or negative duration', () => {
    expect(
      computeSlots({
        windows: [window(1, '09:00', '17:00')],
        durationMinutes: 0,
        bookings: [],
        from: MONDAY,
      }),
    ).toEqual([])
  })

  it('returns slots sorted by start time across multiple windows', () => {
    const slots = computeSlots({
      windows: [window(1, '13:00', '14:00'), window(1, '09:00', '10:00')],
      durationMinutes: 30,
      bookings: [],
      from: MONDAY,
      days: 1,
    })
    expect(slots.map((slot) => slot.start)).toEqual([
      '2026-01-05T09:00:00.000Z',
      '2026-01-05T09:30:00.000Z',
      '2026-01-05T13:00:00.000Z',
      '2026-01-05T13:30:00.000Z',
    ])
  })
})

describe('overlapsBooking', () => {
  const bookings = [{ scheduledAt: new Date('2026-01-05T10:00:00.000Z'), durationMinutes: 60 }]

  it('detects a full overlap', () => {
    expect(
      overlapsBooking(
        bookings,
        new Date('2026-01-05T10:00:00.000Z'),
        new Date('2026-01-05T11:00:00.000Z'),
      ),
    ).toBe(true)
  })

  it('detects a partial overlap from either side', () => {
    expect(
      overlapsBooking(
        bookings,
        new Date('2026-01-05T09:30:00.000Z'),
        new Date('2026-01-05T10:15:00.000Z'),
      ),
    ).toBe(true)
    expect(
      overlapsBooking(
        bookings,
        new Date('2026-01-05T10:45:00.000Z'),
        new Date('2026-01-05T11:30:00.000Z'),
      ),
    ).toBe(true)
  })

  it('allows adjacent windows', () => {
    expect(
      overlapsBooking(
        bookings,
        new Date('2026-01-05T09:00:00.000Z'),
        new Date('2026-01-05T10:00:00.000Z'),
      ),
    ).toBe(false)
    expect(
      overlapsBooking(
        bookings,
        new Date('2026-01-05T11:00:00.000Z'),
        new Date('2026-01-05T12:00:00.000Z'),
      ),
    ).toBe(false)
  })

  it('allows a booking fully outside the window', () => {
    expect(
      overlapsBooking(
        bookings,
        new Date('2026-01-05T12:00:00.000Z'),
        new Date('2026-01-05T13:00:00.000Z'),
      ),
    ).toBe(false)
  })
})
