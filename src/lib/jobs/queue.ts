// Postgres-backed durable job queue (plan §7 Phase 0).
//
// Claims are atomic: a worker takes the oldest due pending row with
// FOR UPDATE SKIP LOCKED, so concurrent workers never claim the same job and
// blocked rows do not stall the queue. Retries reschedule the same row with
// exponential backoff; exhaustion marks it failed. There is no in-memory
// state and no fake sleeps — the database is the queue.

import { and, eq, sql } from 'drizzle-orm'

import { db } from '@/lib/db/index'
import { jobRuns, jobs } from '@/lib/db/schema/jobs'
import { DEFAULT_MAX_ATTEMPTS, nextRetryDelayMs, shouldRetryJob } from '@/lib/jobs/policy'
import type { JobStatus } from '@/lib/jobs/types'

export type { JobStatus }

export type Job = typeof jobs.$inferSelect
export type NewJob = typeof jobs.$inferInsert

export interface EnqueueJobInput {
  accountId: string
  type: string
  payload?: Record<string, unknown>
  /** Earliest time the job becomes claimable. Defaults to now. */
  scheduledAt?: Date
  maxAttempts?: number
}

export interface ClaimedJob {
  job: Job
  /** The `job_runs` row recording this attempt. */
  runId: string
}

export async function enqueueJob(input: EnqueueJobInput): Promise<Job> {
  const [job] = await db
    .insert(jobs)
    .values({
      accountId: input.accountId,
      type: input.type,
      payload: input.payload ?? {},
      scheduledAt: input.scheduledAt ?? new Date(),
      maxAttempts: input.maxAttempts ?? DEFAULT_MAX_ATTEMPTS,
    })
    .returning()
  return job
}

/**
 * Atomically claim the oldest due pending job, if any. Returns undefined when
 * the queue is empty or nothing is due yet.
 */
export async function claimNextJob(): Promise<ClaimedJob | undefined> {
  const dueJobId = sql`(
    SELECT id FROM jobs
    WHERE status = 'pending' AND scheduled_at <= now()
    ORDER BY scheduled_at
    FOR UPDATE SKIP LOCKED
    LIMIT 1
  )`
  const [claimed] = await db
    .update(jobs)
    .set({
      status: 'running',
      startedAt: new Date(),
      attempts: sql`${jobs.attempts} + 1`,
    })
    .where(eq(jobs.id, dueJobId))
    .returning()
  if (!claimed) {
    return undefined
  }
  const [run] = await db
    .insert(jobRuns)
    .values({ jobId: claimed.id, status: 'running' })
    .returning()
  return { job: claimed, runId: run.id }
}

export async function completeJob(
  jobId: string,
  runId: string,
  result: Record<string, unknown>,
): Promise<void> {
  await db
    .update(jobs)
    .set({ status: 'completed', completedAt: new Date(), result })
    .where(eq(jobs.id, jobId))
  await db
    .update(jobRuns)
    .set({ status: 'completed', completedAt: new Date(), output: result })
    .where(eq(jobRuns.id, runId))
}

/**
 * Record a failed attempt. The job is rescheduled with exponential backoff
 * while attempts remain; otherwise it is marked failed for good.
 */
export async function failJob(jobId: string, runId: string, error: string): Promise<'retried' | 'failed'> {
  const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1)
  if (!job) {
    throw new Error(`Job ${jobId} not found`)
  }
  const completedAt = new Date()
  await db
    .update(jobRuns)
    .set({ status: 'failed', error, completedAt })
    .where(eq(jobRuns.id, runId))
  if (shouldRetryJob(job)) {
    const scheduledAt = new Date(Date.now() + nextRetryDelayMs(job.attempts))
    await db
      .update(jobs)
      .set({ status: 'pending', scheduledAt, error })
      .where(eq(jobs.id, jobId))
    return 'retried'
  }
  await db
    .update(jobs)
    .set({ status: 'failed', completedAt, error })
    .where(eq(jobs.id, jobId))
  return 'failed'
}

/** Cancel a job that has not started yet. Running jobs cannot be cancelled. */
export async function cancelJob(jobId: string): Promise<boolean> {
  const rows = await db
    .update(jobs)
    .set({ status: 'cancelled', completedAt: new Date() })
    .where(and(eq(jobs.id, jobId), eq(jobs.status, 'pending')))
    .returning({ id: jobs.id })
  return rows.length > 0
}

export async function getJob(jobId: string): Promise<Job | undefined> {
  const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId)).limit(1)
  return job
}

export async function listJobRuns(jobId: string): Promise<(typeof jobRuns.$inferSelect)[]> {
  return db.select().from(jobRuns).where(eq(jobRuns.jobId, jobId))
}