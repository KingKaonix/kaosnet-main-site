import { randomUUID } from 'node:crypto'

import { db } from './db'

export type LeadStatus =
  | 'NEW'
  | 'ENRICHING'
  | 'ENRICHED'
  | 'AUDIT_GENERATING'
  | 'AUDIT_READY'
  | 'REPORT_DELIVERED'
  | 'NURTURING'
  | 'BOOKED'
  | 'DISCOVERY_DONE'
  | 'PROPOSAL_SENT'
  | 'PROPOSAL_SIGNED'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_FAILED'
  | 'LOST'
  | 'CLIENT'
  | 'OPTED_OUT'
  | 'EMAIL_INVALID'

export type Lead = {
  id: string
  email: string
  phone: string | null
  businessName: string
  website: string | null
  name: string
  formFields: Record<string, unknown>
  enrichmentData: Record<string, unknown> | null
  status: LeadStatus
  source: string
  county: string
  tenantId: string | null
  createdAt: string
  updatedAt: string
}

export type NurtureJob = {
  leadId: string
  day: number
  subject: string
  template: 'day0' | 'day2' | 'day5' | 'day10' | 'day14'
  scheduledAt: string
  status: 'pending' | 'sent' | 'failed' | 'cancelled'
  attempts?: number
  sentAt?: string
  error?: string
  nextAttemptAt?: string
  cancelledAt?: string
}

export type NurtureStatus = {
  enrolled: boolean
  optedOut: boolean
  jobs: NurtureJob[]
}

export type EnrichmentEvent = {
  id: string
  leadId: string
  type: string
  data: Record<string, unknown> | null
  success: boolean
  error: string | null
  createdAt: string
}

export type CreateLeadInput = {
  email: string
  phone?: string
  businessName: string
  website?: string
  name: string
  county: string
  source?: string
  tenantId?: string
}

const INSERT_LEAD = db.prepare(`
INSERT INTO leads (id, email, phone, business_name, website, name, form_fields, status, source, county, tenant_id, created_at, updated_at)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
`)

const FIND_LEAD_BY_ID = db.prepare('SELECT * FROM leads WHERE id = ?')
const FIND_LEAD_BY_EMAIL_BUSINESS = db.prepare(`
SELECT * FROM leads 
WHERE email = ? AND business_name = ? 
AND datetime(created_at) > datetime('now', '-30 days')
ORDER BY created_at DESC LIMIT 1
`)

const UPDATE_LEAD_STATUS = db.prepare(`
UPDATE leads SET status = ?, updated_at = datetime('now'), enrichment_data = COALESCE(enrichment_data, '{}') WHERE id = ?
`)

const UPDATE_ENRICHMENT_DATA = db.prepare(`
UPDATE leads SET enrichment_data = ?, updated_at = datetime('now') WHERE id = ?
`)

const INSERT_ENRICHMENT_EVENT = db.prepare(`
INSERT INTO enrichment_events (id, lead_id, type, data, success, error, created_at)
VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
`)

const GET_ENRICHMENT_EVENTS = db.prepare(
  'SELECT * FROM enrichment_events WHERE lead_id = ? ORDER BY created_at',
)

const COUNT_LEADS_TODAY = db.prepare<[], { count: number }>(`
SELECT COUNT(*) as count FROM leads WHERE date(created_at) = date('now')
`)

const COUNT_LEADS_BY_STATUS = db.prepare<[], { status: string; count: number }>(`
SELECT status, COUNT(*) as count FROM leads GROUP BY status
`)

function rowToLead(row: unknown): Lead {
  const r = row as Record<string, unknown>
  return {
    id: r.id as string,
    email: r.email as string,
    phone: r.phone as string | null,
    businessName: r.business_name as string,
    website: r.website as string | null,
    name: r.name as string,
    formFields: JSON.parse(r.form_fields as string),
    enrichmentData: r.enrichment_data ? JSON.parse(r.enrichment_data as string) : null,
    status: r.status as LeadStatus,
    source: r.source as string,
    county: r.county as string,
    tenantId: r.tenant_id as string | null,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }
}

function rowToEvent(row: unknown): EnrichmentEvent {
  const r = row as Record<string, unknown>
  return {
    id: r.id as string,
    leadId: r.lead_id as string,
    type: r.type as string,
    data: r.data ? JSON.parse(r.data as string) : null,
    success: r.success === 1,
    error: r.error as string | null,
    createdAt: r.created_at as string,
  }
}

export function createLead(input: CreateLeadInput): Lead {
  const id = randomUUID()
  const formFields = {
    email: input.email,
    phone: input.phone,
    businessName: input.businessName,
    website: input.website,
    name: input.name,
  }

  INSERT_LEAD.run(
    id,
    input.email,
    input.phone ?? null,
    input.businessName,
    input.website ?? null,
    input.name,
    JSON.stringify(formFields),
    'NEW',
    input.source ?? 'rankings-widget',
    input.county,
    input.tenantId ?? null,
  )

  return {
    id,
    email: input.email,
    phone: input.phone ?? null,
    businessName: input.businessName,
    website: input.website ?? null,
    name: input.name,
    formFields,
    enrichmentData: null,
    status: 'NEW',
    source: input.source ?? 'rankings-widget',
    county: input.county,
    tenantId: input.tenantId ?? null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
}

export function findLeadById(id: string): Lead | null {
  try {
    const row = FIND_LEAD_BY_ID.get(id)
    return row ? rowToLead(row) : null
  } catch {
    return null
  }
}

export function findDuplicateLead(email: string, businessName: string): Lead | null {
  const row = FIND_LEAD_BY_EMAIL_BUSINESS.get(email, businessName)
  return row ? rowToLead(row) : null
}

export function updateLeadStatus(id: string, status: LeadStatus): void {
  UPDATE_LEAD_STATUS.run(status, id)
}

export function updateEnrichmentData(id: string, data: Record<string, unknown>): void {
  UPDATE_ENRICHMENT_DATA.run(JSON.stringify(data), id)
}

export function mergeEnrichmentData(id: string, data: Record<string, unknown>): void {
  const lead = findLeadById(id)
  if (!lead) return
  updateEnrichmentData(id, Object.assign({}, lead.enrichmentData, data))
}

export function addEnrichmentEvent(
  leadId: string,
  type: string,
  data: Record<string, unknown> | null,
  success: boolean,
  error?: string,
): void {
  INSERT_ENRICHMENT_EVENT.run(
    randomUUID(),
    leadId,
    type,
    data ? JSON.stringify(data) : null,
    success ? 1 : 0,
    error ?? null,
  )
}

export function getEnrichmentEvents(leadId: string): EnrichmentEvent[] {
  const rows = GET_ENRICHMENT_EVENTS.all(leadId)
  return rows.map(rowToEvent)
}

export function getLeadWithEvents(id: string): { lead: Lead | null; events: EnrichmentEvent[] } {
  const lead = findLeadById(id)
  if (!lead) return { lead: null, events: [] }
  return { lead, events: getEnrichmentEvents(id) }
}

const NURTURE_SCHEDULE: Array<Omit<NurtureJob, 'leadId' | 'scheduledAt' | 'status'>> = [
  { day: 0, subject: 'Your SEO Audit Scope & What We Found', template: 'day0' },
  { day: 2, subject: '3 Quick Wins You Can Implement Today', template: 'day2' },
  { day: 5, subject: 'Book Your 15-Minute Report Walkthrough', template: 'day5' },
  { day: 10, subject: 'How a Similar Business Improved 8 Spots in 90 Days', template: 'day10' },
  { day: 14, subject: 'Last Chance: 2 Spots Left This Month', template: 'day14' },
]

export function scheduleNurture(leadId: string, reportDeliveredAt: string): NurtureJob[] {
  const lead = findLeadById(leadId)
  if (!lead || lead.status === 'OPTED_OUT' || lead.status === 'EMAIL_INVALID') return []
  const existing = Array.isArray(lead.enrichmentData?.nurtureJobs)
    ? (lead.enrichmentData.nurtureJobs as NurtureJob[])
    : []
  if (existing.some((job) => job.status === 'pending' || job.status === 'sent')) return existing
  const reportDate = new Date(reportDeliveredAt)
  if (Number.isNaN(reportDate.getTime())) throw new Error('Invalid report delivery date')
  const jobs = NURTURE_SCHEDULE.map((email) => {
    const scheduledAt = new Date(reportDate.getTime() + email.day * 24 * 60 * 60 * 1000)
    return Object.assign({}, email, {
      leadId,
      scheduledAt: scheduledAt.toISOString(),
      status: 'pending' as const,
      attempts: 0,
    })
  })
  mergeEnrichmentData(leadId, { nurtureJobs: jobs, reportDeliveredAt })
  updateLeadStatus(leadId, 'NURTURING')
  addEnrichmentEvent(leadId, 'NURTURE_SEQUENCE_STARTED', { reportDeliveredAt }, true)
  return jobs
}

export function getNurtureStatus(leadId: string): NurtureStatus | null {
  const lead = findLeadById(leadId)
  if (!lead) return null
  const jobs = Array.isArray(lead.enrichmentData?.nurtureJobs)
    ? (lead.enrichmentData.nurtureJobs as NurtureJob[])
    : []
  return {
    enrolled: jobs.length > 0,
    optedOut: lead.status === 'OPTED_OUT' || lead.enrichmentData?.optedOut === true,
    jobs,
  }
}

export function markLeadEmailInvalid(leadId: string): Lead | null {
  const lead = findLeadById(leadId)
  if (!lead) return null
  const now = new Date().toISOString()
  const jobs = Array.isArray(lead.enrichmentData?.nurtureJobs)
    ? (lead.enrichmentData.nurtureJobs as NurtureJob[]).map((job) =>
        job.status === 'pending' || job.status === 'failed'
          ? Object.assign({}, job, {
              status: 'cancelled' as const,
              cancelledAt: now,
              error: 'Hard bounce',
            })
          : job,
      )
    : []
  updateLeadStatus(leadId, 'EMAIL_INVALID')
  mergeEnrichmentData(leadId, { nurtureJobs: jobs, emailInvalidAt: now })
  addEnrichmentEvent(leadId, 'HARD_BOUNCE', null, true)
  return findLeadById(leadId)
}

export function optOutLead(leadId: string): Lead | null {
  const lead = findLeadById(leadId)
  if (!lead) return null
  const now = new Date().toISOString()
  const jobs = Array.isArray(lead.enrichmentData?.nurtureJobs)
    ? (lead.enrichmentData.nurtureJobs as NurtureJob[]).map((job) =>
        job.status === 'pending' || job.status === 'failed'
          ? Object.assign({}, job, { status: 'cancelled' as const, cancelledAt: now })
          : job,
      )
    : []
  updateLeadStatus(leadId, 'OPTED_OUT')
  mergeEnrichmentData(leadId, { optedOut: true, optedOutAt: now, nurtureJobs: jobs })
  addEnrichmentEvent(leadId, 'OPT_OUT', null, true)
  return findLeadById(leadId)
}

export function getLeadsCountToday(): number {
  try {
    return COUNT_LEADS_TODAY.get()?.count ?? 0
  } catch {
    return 0
  }
}

export function findAllLeads(): Lead[] {
  try {
    const rows = db.prepare('SELECT * FROM leads ORDER BY created_at DESC').all()
    return rows.map(rowToLead)
  } catch {
    return []
  }
}

export function findLeadsNeedingNurture(): Lead[] {
  const rows = db
    .prepare(`
    SELECT * FROM leads 
    WHERE status IN ('NURTURING', 'REPORT_DELIVERED')
    OR (enrichment_data IS NOT NULL AND enrichment_data LIKE '%nurtureJobs%')
    ORDER BY created_at DESC
  `)
    .all()
  return rows.map(rowToLead)
}

export function getLeadsByStatus(): Record<string, number> {
  try {
    const rows = COUNT_LEADS_BY_STATUS.all() as Array<{ status: string; count: number }>
    return Object.fromEntries(rows.map((r) => [r.status, r.count]))
  } catch {
    return {}
  }
}

export type DuplicateLead = {
  email: string
  businessName: string
  count: number
  leadIds: string[]
  firstCreatedAt: string
  lastCreatedAt: string
}

const FIND_DUPLICATE_LEADS = db.prepare(`
SELECT email, business_name, COUNT(*) as count, GROUP_CONCAT(id) as lead_ids, MIN(created_at) as first_created, MAX(created_at) as last_created
FROM leads
WHERE datetime(created_at) > datetime('now', '-30 days')
GROUP BY email, business_name
HAVING COUNT(*) > 1
ORDER BY count DESC
`)

export function findDuplicateLeads(): DuplicateLead[] {
  const rows = FIND_DUPLICATE_LEADS.all() as Array<{
    email: string
    business_name: string
    count: number
    lead_ids: string
    first_created: string
    last_created: string
  }>
  return rows.map((r) => ({
    email: r.email,
    businessName: r.business_name,
    count: r.count,
    leadIds: r.lead_ids.split(','),
    firstCreatedAt: r.first_created,
    lastCreatedAt: r.last_created,
  }))
}
