// Job worker (plan §7 Phase 0).
//
// `processNextJob` is one queue tick: claim at most one due job, run its
// handler, record the outcome. It is safe to call from a cron schedule or a
// serverless invocation. `startWorker` runs the same tick in a loop for
// long-lived processes; the idle wait is a real poll interval against the
// durable queue, never a simulated job execution.

import { claimNextJob, completeJob, failJob } from '@/lib/jobs/queue'
import type { JobHandler } from '@/lib/jobs/types'

export type { JobContext, JobHandler, JobResult } from '@/lib/jobs/types'

const DEFAULT_POLL_INTERVAL_MS = 1_000

export interface ProcessResult {
  status: 'processed' | 'idle'
  jobId?: string
}

/** Claim and run at most one due job. Handler errors are recorded as failed attempts. */
export async function processNextJob(handler: JobHandler): Promise<ProcessResult> {
  const claimed = await claimNextJob()
  if (!claimed) {
    return { status: 'idle' }
  }
  const { job, runId } = claimed
  const context = {
    jobId: job.id,
    runId,
    payload: (job.payload ?? {}) as Record<string, unknown>,
    attempt: job.attempts,
  }
  try {
    const result = await handler(context)
    await completeJob(job.id, runId, result ?? {})
    return { status: 'processed', jobId: job.id }
  } catch (error) {
    await failJob(job.id, runId, error instanceof Error ? error.message : String(error))
    return { status: 'processed', jobId: job.id }
  }
}

export interface WorkerOptions {
  handler: JobHandler
  /** Delay between queue polls while idle. Defaults to 1s. */
  pollIntervalMs?: number
  /** Called when queue infrastructure (e.g. the database) fails; the loop keeps running. */
  onError?: (error: unknown) => void
}

export interface Worker {
  stop(): void
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Run `processNextJob` in a loop until `stop()` is called (takes effect after the current tick). */
export function startWorker(options: WorkerOptions): Worker {
  let stopped = false
  const pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS

  const loop = async (): Promise<void> => {
    while (!stopped) {
      try {
        // Sequential by design: one job per tick, then a real poll interval.
        // eslint-disable-next-line eslint/no-await-in-loop -- tick must finish before the next poll
        await processNextJob(options.handler)
      } catch (error) {
        options.onError?.(error)
      }
      if (stopped) break
      // eslint-disable-next-line eslint/no-await-in-loop -- idle wait between polls
      await sleep(pollIntervalMs)
    }
  }

  void loop()

  return {
    stop() {
      stopped = true
    },
  }
}
