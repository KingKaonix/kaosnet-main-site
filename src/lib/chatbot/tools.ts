// AI Chatbot tool suite (plan §7 Phase 2 reference product).
//
// Four tools, per the plan: book_appointment, capture_lead, escalate,
// show_case_study. The model (via OmniRoute) emits JSON-encoded arguments;
// they are untrusted input, so every tool goes through pure validation here
// before touching the database. Validation failures are returned to the model
// as tool results (it can correct and retry), never thrown as API errors.
//
// Domain writes follow the flywheel schema:
//   - capture_lead      → leads row (source 'chatbot')
//   - book_appointment  → alerts row (type 'appointment_request'); the native
//     Scheduling product lands in Phase 3 and will own real bookings
//   - escalate          → alerts row (type 'escalation', severity 'high')
//   - show_case_study   → read-only social proof from src/content/testimonials

import { db } from '@/lib/db/index'
import { alerts, leads } from '@/lib/db/schema/flywheel'
import { testimonials } from '@/content/testimonials'
import type { ToolCall, ToolDefinition } from '@/lib/ai/omniroute'

export const CHATBOT_TOOL_NAMES = [
  'book_appointment',
  'capture_lead',
  'escalate',
  'show_case_study',
] as const

export type ChatbotToolName = (typeof CHATBOT_TOOL_NAMES)[number]

export function isChatbotToolName(value: string): value is ChatbotToolName {
  return (CHATBOT_TOOL_NAMES as readonly string[]).includes(value)
}

export const CHATBOT_TOOLS: ToolDefinition[] = [
  {
    type: 'function',
    function: {
      name: 'capture_lead',
      description:
        'Record a visitor as a lead after they have shown interest (asked for a callback, ' +
        'demo, quote, or asked to be contacted). Collect name, email, business name and ' +
        'county first; never invent values the visitor has not given.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Visitor full name' },
          email: { type: 'string', description: 'Visitor email address' },
          business_name: { type: 'string', description: "Visitor's business or organisation name" },
          county: { type: 'string', description: 'County the business operates in' },
          website: { type: 'string', description: 'Business website URL, if known' },
          message: { type: 'string', description: 'What the visitor asked for, in one sentence' },
        },
        required: ['name', 'email', 'business_name', 'county'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'book_appointment',
      description:
        'Record a request for a call or appointment. The team follows up to confirm a ' +
        'time; do not promise a specific slot.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Visitor full name' },
          email: { type: 'string', description: 'Visitor email address' },
          preferred_time: { type: 'string', description: 'Preferred day/time window, if stated' },
          notes: { type: 'string', description: 'Anything the visitor wants covered' },
        },
        required: ['name', 'email'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'escalate',
      description:
        'Hand the conversation to a human immediately: the visitor is upset, the request ' +
        'is out of scope, or they explicitly asked for a person.',
      parameters: {
        type: 'object',
        properties: {
          reason: { type: 'string', description: 'Why the conversation needs a human' },
          urgency: {
            type: 'string',
            enum: ['low', 'medium', 'high'],
            description: 'How urgent the follow-up is',
          },
        },
        required: ['reason'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'show_case_study',
      description:
        'Share proof of past results with the visitor. Returns real client quotes; relay ' +
        'them honestly and never embellish.',
      parameters: {
        type: 'object',
        properties: {
          topic: {
            type: 'string',
            description: 'Optional focus (e.g. "automation", "SEO"); omit for the general set',
          },
        },
        additionalProperties: false,
      },
    },
  },
]

// ---------------------------------------------------------------------------
// Pure validation (unit-tested; no DB, no I/O)
// ---------------------------------------------------------------------------

export class ToolArgumentError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ToolArgumentError'
  }
}

/** Parse model-supplied JSON arguments; blank/invalid JSON is a tool error. */
export function parseToolArguments(raw: string): Record<string, unknown> {
  if (raw.trim().length === 0) return {}
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new ToolArgumentError('Arguments were not valid JSON')
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new ToolArgumentError('Arguments must be a JSON object')
  }
  return parsed as Record<string, unknown>
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function requireString(args: Record<string, unknown>, field: string, maxLength = 500): string {
  const value = args[field]
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ToolArgumentError(`"${field}" is required`)
  }
  if (value.length > maxLength) {
    throw new ToolArgumentError(`"${field}" is too long (max ${maxLength} characters)`)
  }
  return value.trim()
}

function optionalString(
  args: Record<string, unknown>,
  field: string,
  maxLength = 2000,
): string | undefined {
  const value = args[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new ToolArgumentError(`"${field}" must be a string`)
  }
  if (value.length > maxLength) {
    throw new ToolArgumentError(`"${field}" is too long (max ${maxLength} characters)`)
  }
  const trimmed = value.trim()
  return trimmed.length === 0 ? undefined : trimmed
}

export type CaptureLeadArgs = {
  name: string
  email: string
  businessName: string
  county: string
  website?: string
  message?: string
}

export function validateCaptureLeadArgs(args: Record<string, unknown>): CaptureLeadArgs {
  const email = requireString(args, 'email', 320)
  if (!EMAIL_PATTERN.test(email)) {
    throw new ToolArgumentError('"email" is not a valid email address')
  }
  const website = optionalString(args, 'website', 500)
  if (website !== undefined && !/^https?:\/\/\S+$/i.test(website)) {
    throw new ToolArgumentError('"website" must be an http(s) URL')
  }
  return {
    name: requireString(args, 'name', 200),
    email: email.toLowerCase(),
    businessName: requireString(args, 'business_name', 200),
    county: requireString(args, 'county', 120),
    website,
    message: optionalString(args, 'message'),
  }
}

export type BookAppointmentArgs = {
  name: string
  email: string
  preferredTime?: string
  notes?: string
}

export function validateBookAppointmentArgs(args: Record<string, unknown>): BookAppointmentArgs {
  const email = requireString(args, 'email', 320)
  if (!EMAIL_PATTERN.test(email)) {
    throw new ToolArgumentError('"email" is not a valid email address')
  }
  return {
    name: requireString(args, 'name', 200),
    email: email.toLowerCase(),
    preferredTime: optionalString(args, 'preferred_time', 200),
    notes: optionalString(args, 'notes'),
  }
}

export type EscalateArgs = {
  reason: string
  urgency: 'low' | 'medium' | 'high'
}

export function validateEscalateArgs(args: Record<string, unknown>): EscalateArgs {
  const urgencyRaw = optionalString(args, 'urgency', 20) ?? 'medium'
  if (urgencyRaw !== 'low' && urgencyRaw !== 'medium' && urgencyRaw !== 'high') {
    throw new ToolArgumentError('"urgency" must be low, medium or high')
  }
  return {
    reason: requireString(args, 'reason', 1000),
    urgency: urgencyRaw,
  }
}

export type CaseStudy = {
  title: string
  quote: string
  author: string
  role: string
}

/**
 * Select social-proof entries for show_case_study. Topic matching is a simple
 * keyword filter over quote/role text; with no match (or no topic) the first
 * three entries are returned so the visitor always gets something real.
 */
export function selectCaseStudies(topic?: string): CaseStudy[] {
  const all: CaseStudy[] = testimonials.items.map((item) => ({
    title: `${item.author}, ${item.role}`,
    quote: item.quote,
    author: item.author,
    role: item.role,
  }))
  if (topic === undefined) return all.slice(0, 3)
  const needle = topic.toLowerCase()
  const matches = all.filter(
    (study) =>
      study.quote.toLowerCase().includes(needle) || study.role.toLowerCase().includes(needle),
  )
  return matches.length > 0 ? matches.slice(0, 3) : all.slice(0, 3)
}

// ---------------------------------------------------------------------------
// Execution (DB writes; called by the agent loop)
// ---------------------------------------------------------------------------

export type ToolExecutionResult =
  | { ok: true; detail: string; data?: Record<string, unknown> }
  | { ok: false; error: string }

/**
 * Execute one model-requested tool call against the org's data. Argument
 * validation failures come back as ok:false results so the model can correct
 * them; only genuine infrastructure failures throw.
 */
export async function executeToolCall(orgId: string, call: ToolCall): Promise<ToolExecutionResult> {
  const name = call.function.name
  if (!isChatbotToolName(name)) {
    return { ok: false, error: `Unknown tool "${name}"` }
  }

  let args: Record<string, unknown>
  try {
    args = parseToolArguments(call.function.arguments)
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Invalid arguments' }
  }

  try {
    switch (name) {
      case 'capture_lead': {
        const validated = validateCaptureLeadArgs(args)
        const rows = await db
          .insert(leads)
          .values({
            accountId: orgId,
            email: validated.email,
            name: validated.name,
            businessName: validated.businessName,
            county: validated.county,
            website: validated.website ?? null,
            source: 'chatbot',
            status: 'new',
          })
          .returning({ id: leads.id })
        return {
          ok: true,
          detail: `Lead recorded for ${validated.name} (${validated.email}).`,
          data: { leadId: rows[0]?.id },
        }
      }
      case 'book_appointment': {
        const validated = validateBookAppointmentArgs(args)
        await db.insert(alerts).values({
          accountId: orgId,
          type: 'appointment_request',
          severity: 'info',
          message: `Appointment request from ${validated.name} (${validated.email})`,
          data: {
            name: validated.name,
            email: validated.email,
            preferredTime: validated.preferredTime ?? null,
            notes: validated.notes ?? null,
          },
        })
        return {
          ok: true,
          detail: 'Appointment request recorded. The team will follow up to confirm a time.',
        }
      }
      case 'escalate': {
        const validated = validateEscalateArgs(args)
        await db.insert(alerts).values({
          accountId: orgId,
          type: 'escalation',
          severity: validated.urgency === 'high' ? 'high' : 'info',
          message: `Escalation (${validated.urgency}): ${validated.reason}`,
          data: { reason: validated.reason, urgency: validated.urgency },
        })
        return {
          ok: true,
          detail: 'Escalated to the team. A human will follow up.',
        }
      }
      case 'show_case_study': {
        const topic = optionalString(args, 'topic', 120)
        const studies = selectCaseStudies(topic)
        return {
          ok: true,
          detail: `Returned ${studies.length} client quote(s).`,
          data: { caseStudies: studies },
        }
      }
    }
  } catch (error) {
    if (error instanceof ToolArgumentError) {
      return { ok: false, error: error.message }
    }
    throw error
  }
}
