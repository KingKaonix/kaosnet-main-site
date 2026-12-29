import { afterEach, describe, expect, it } from 'vitest'

import {
  DONE_SENTINEL,
  ToolCallAccumulator,
  getOmniRouteConfig,
  parseUpstreamChunk,
} from '@/lib/ai/omniroute'

const ENV_KEYS = ['OPENAI_API_KEY', 'OPENAI_BASE_URL', 'OPENAI_MODEL'] as const
const savedEnv: Record<string, string | undefined> = {}

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) {
      delete process.env[key]
    } else {
      process.env[key] = savedEnv[key]
    }
  }
})

function stashEnv(): void {
  for (const key of ENV_KEYS) {
    savedEnv[key] = process.env[key]
  }
}

describe('getOmniRouteConfig', () => {
  it('throws a 500 ApiError when the key is missing', () => {
    stashEnv()
    delete process.env.OPENAI_API_KEY
    expect(() => getOmniRouteConfig()).toThrowError(/not configured/)
  })

  it('falls back to the OpenAI defaults', () => {
    stashEnv()
    process.env.OPENAI_API_KEY = 'test-key'
    delete process.env.OPENAI_BASE_URL
    delete process.env.OPENAI_MODEL
    const config = getOmniRouteConfig()
    expect(config.baseUrl).toBe('https://api.openai.com/v1')
    expect(config.model).toBe('gpt-4o-mini')
    expect(config.apiKey).toBe('test-key')
  })

  it('honours env overrides and trims trailing slashes', () => {
    stashEnv()
    process.env.OPENAI_API_KEY = 'test-key'
    process.env.OPENAI_BASE_URL = 'https://gateway.example.org/v1///'
    process.env.OPENAI_MODEL = 'kaos-brain'
    const config = getOmniRouteConfig()
    expect(config.baseUrl).toBe('https://gateway.example.org/v1')
    expect(config.model).toBe('kaos-brain')
  })
})

describe('parseUpstreamChunk', () => {
  it('parses a choice payload', () => {
    const chunk = parseUpstreamChunk(
      JSON.stringify({ choices: [{ delta: { content: 'hi' } }] }),
    )
    expect(chunk?.choices?.[0]?.delta?.content).toBe('hi')
  })

  it('returns null for the DONE sentinel', () => {
    expect(parseUpstreamChunk(DONE_SENTINEL)).toBeNull()
  })

  it('returns null for malformed JSON instead of throwing', () => {
    expect(parseUpstreamChunk('{not json')).toBeNull()
  })
})

describe('ToolCallAccumulator', () => {
  it('assembles fragmented deltas by index', () => {
    const accumulator = new ToolCallAccumulator()
    accumulator.add({ index: 0, id: 'call_1', function: { name: 'capture_lead', arguments: '' } })
    accumulator.add({ index: 0, function: { arguments: '{"name":"' } })
    accumulator.add({ index: 0, function: { arguments: 'Ada"}' } })
    expect(accumulator.result()).toEqual([
      {
        id: 'call_1',
        type: 'function',
        function: { name: 'capture_lead', arguments: '{"name":"Ada"}' },
      },
    ])
  })

  it('keeps parallel calls separate', () => {
    const accumulator = new ToolCallAccumulator()
    accumulator.add({ index: 0, id: 'a', function: { name: 'escalate', arguments: '{}' } })
    accumulator.add({ index: 1, id: 'b', function: { name: 'show_case_study', arguments: '{}' } })
    accumulator.add({ index: 1, function: { arguments: ' ' } })
    const result = accumulator.result()
    expect(result).toHaveLength(2)
    expect(result[0].function.name).toBe('escalate')
    expect(result[1].function.name).toBe('show_case_study')
    expect(result[1].function.arguments).toBe('{} ')
  })

  it('drops entries that never received a name', () => {
    const accumulator = new ToolCallAccumulator()
    accumulator.add({ index: 0, id: 'ghost', function: { arguments: '{}' } })
    expect(accumulator.result()).toEqual([])
  })

  it('returns an empty list when no tool calls arrived', () => {
    expect(new ToolCallAccumulator().result()).toEqual([])
  })
})