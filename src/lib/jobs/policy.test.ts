import { describe, expect, it } from 'vitest'

import { nextRetryDelayMs, shouldRetryJob } from '@/lib/jobs/policy'

describe('nextRetryDelayMs', () => {
  it('backs off exponentially from the first attempt', () => {
    expect(nextRetryDelayMs(1)).toBe(30_000)
    expect(nextRetryDelayMs(2)).toBe(60_000)
    expect(nextRetryDelayMs(3)).toBe(120_000)
    expect(nextRetryDelayMs(4)).toBe(240_000)
  })

  it('caps the delay at 30 minutes', () => {
    expect(nextRetryDelayMs(10)).toBe(30 * 60_000)
    expect(nextRetryDelayMs(100)).toBe(30 * 60_000)
  })

  it('never returns a negative or zero delay', () => {
    expect(nextRetryDelayMs(0)).toBeGreaterThan(0)
    expect(nextRetryDelayMs(-5)).toBeGreaterThan(0)
  })
})

describe('shouldRetryJob', () => {
  it('retries while attempts remain below the maximum', () => {
    expect(shouldRetryJob({ attempts: 1, maxAttempts: 3 })).toBe(true)
    expect(shouldRetryJob({ attempts: 2, maxAttempts: 3 })).toBe(true)
  })

  it('stops retrying once attempts reach the maximum', () => {
    expect(shouldRetryJob({ attempts: 3, maxAttempts: 3 })).toBe(false)
    expect(shouldRetryJob({ attempts: 4, maxAttempts: 3 })).toBe(false)
  })
})
