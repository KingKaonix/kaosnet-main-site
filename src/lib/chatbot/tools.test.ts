import { describe, expect, it } from 'vitest'

import {
  CHATBOT_TOOLS,
  ToolArgumentError,
  isChatbotToolName,
  parseToolArguments,
  selectCaseStudies,
  validateBookAppointmentArgs,
  validateCaptureLeadArgs,
  validateEscalateArgs,
} from '@/lib/chatbot/tools'

describe('tool definitions', () => {
  it('ships exactly the four planned tools', () => {
    expect(CHATBOT_TOOLS.map((tool) => tool.function.name).sort()).toEqual([
      'book_appointment',
      'capture_lead',
      'escalate',
      'show_case_study',
    ])
  })

  it('recognises known tool names only', () => {
    expect(isChatbotToolName('capture_lead')).toBe(true)
    expect(isChatbotToolName('drop_database')).toBe(false)
  })
})

describe('parseToolArguments', () => {
  it('accepts a JSON object', () => {
    expect(parseToolArguments('{"a":1}')).toEqual({ a: 1 })
  })

  it('treats blank arguments as an empty object', () => {
    expect(parseToolArguments('   ')).toEqual({})
  })

  it('rejects malformed JSON', () => {
    expect(() => parseToolArguments('{oops')).toThrow(ToolArgumentError)
  })

  it('rejects non-object payloads', () => {
    expect(() => parseToolArguments('[1,2]')).toThrow(ToolArgumentError)
    expect(() => parseToolArguments('"text"')).toThrow(ToolArgumentError)
  })
})

describe('validateCaptureLeadArgs', () => {
  const valid = {
    name: 'Ada Lovelace',
    email: 'Ada@Example.com',
    business_name: 'Analytical Engines Ltd',
    county: 'Kent',
  }

  it('accepts a complete lead and normalises the email', () => {
    const result = validateCaptureLeadArgs(valid)
    expect(result.email).toBe('ada@example.com')
    expect(result.businessName).toBe('Analytical Engines Ltd')
  })

  it('requires every mandatory field', () => {
    for (const field of ['name', 'email', 'business_name', 'county']) {
      const partial: Record<string, unknown> = { ...valid }
      delete partial[field]
      expect(() => validateCaptureLeadArgs(partial)).toThrow(ToolArgumentError)
    }
  })

  it('rejects an invalid email', () => {
    expect(() => validateCaptureLeadArgs({ ...valid, email: 'not-an-email' })).toThrow(/email/)
  })

  it('rejects a non-http website', () => {
    expect(() => validateCaptureLeadArgs({ ...valid, website: 'javascript:alert(1)' })).toThrow(
      /website/,
    )
  })

  it('accepts an http(s) website and optional message', () => {
    const result = validateCaptureLeadArgs({
      ...valid,
      website: 'https://example.com',
      message: 'wants a demo',
    })
    expect(result.website).toBe('https://example.com')
    expect(result.message).toBe('wants a demo')
  })
})

describe('validateBookAppointmentArgs', () => {
  it('requires name and email', () => {
    expect(() => validateBookAppointmentArgs({ email: 'a@b.co' })).toThrow(/name/)
    expect(() => validateBookAppointmentArgs({ name: 'Ada' })).toThrow(/email/)
  })

  it('keeps optional fields out when absent', () => {
    const result = validateBookAppointmentArgs({ name: 'Ada', email: 'ada@example.com' })
    expect(result.preferredTime).toBeUndefined()
    expect(result.notes).toBeUndefined()
  })
})

describe('validateEscalateArgs', () => {
  it('requires a reason', () => {
    expect(() => validateEscalateArgs({})).toThrow(/reason/)
  })

  it('defaults urgency to medium and accepts the enum', () => {
    expect(validateEscalateArgs({ reason: 'upset' }).urgency).toBe('medium')
    expect(validateEscalateArgs({ reason: 'x', urgency: 'high' }).urgency).toBe('high')
  })

  it('rejects an unknown urgency', () => {
    expect(() => validateEscalateArgs({ reason: 'x', urgency: 'urgent' })).toThrow(/urgency/)
  })
})

describe('selectCaseStudies', () => {
  it('returns real quotes with no topic', () => {
    const studies = selectCaseStudies()
    expect(studies.length).toBeGreaterThan(0)
    expect(studies.length).toBeLessThanOrEqual(3)
    for (const study of studies) {
      expect(study.quote.length).toBeGreaterThan(0)
      expect(study.author.length).toBeGreaterThan(0)
    }
  })

  it('filters by topic keyword and falls back to the general set', () => {
    const filtered = selectCaseStudies('operations')
    expect(filtered.length).toBeGreaterThan(0)
    const unknown = selectCaseStudies('zzz-no-match-zzz')
    expect(unknown).toEqual(selectCaseStudies())
  })
})
