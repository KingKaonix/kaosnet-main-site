// Job retry policy (plan §7 Phase 0).
//
// Pure domain logic, deliberately free of database imports so it can be unit
// tested and reused without a live connection.

import type { Job } from '@/lib/jobs/queue'

export const DEFAULT_MAX_ATTEMPTS = 3
const RETRY_BASE_DELAY_MS = 30_000
const RETRY_MAX_DELAY_MS = 30 * 60_000

/** Exponential backoff for attempt `attempts` (1-based): 30s, 60s, 120s … capped at 30min. */
export function nextRetryDelayMs(attempts: number): number {
  const exponent = Math.max(0, attempts - 1)
  return Math.min(RETRY_BASE_DELAY_MS * 2 ** exponent, RETRY_MAX_DELAY_MS)
}

/** A job may be retried while its (post-claim) attempt count is below maxAttempts. */
export function shouldRetryJob(job: Pick<Job, 'attempts' | 'maxAttempts'>): boolean {
  return job.attempts < job.maxAttempts
}
