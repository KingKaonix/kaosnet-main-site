// Job queue types (plan §7 Phase 0).
//
// Durability model: the `jobs` / `job_runs` tables in Postgres are the
// single source of truth. Workers claim rows with FOR UPDATE SKIP LOCKED,
// so any number of workers (or serverless invocations) can share one queue
// without in-memory state or fake sleeps.

export type JobStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'

export interface JobContext {
  jobId: string
  runId: string
  /** The job's `payload` column, defaulting to `{}`. */
  payload: Record<string, unknown>
  /** 1-based attempt number (incremented when the job was claimed). */
  attempt: number
}

export type JobResult = Record<string, unknown> | void

export type JobHandler = (context: JobContext) => Promise<JobResult> | JobResult
