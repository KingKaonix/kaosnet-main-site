// OmniRoute client (plan §7 Phase 2): OpenAI-compatible chat completions with
// streaming and tool-calling. OmniRoute is the model gateway; the wire
// protocol is OpenAI's `/v1/chat/completions`, so the legacy env contract is
// kept: OPENAI_API_KEY (required), OPENAI_BASE_URL (default
// https://api.openai.com/v1), OPENAI_MODEL (default gpt-4o-mini).
//
// This module owns the upstream protocol: request shape, SSE chunk parsing and
// tool-call delta accumulation. The agent loop (src/lib/chatbot/agent.ts)
// owns conversation policy on top.

import { ApiError, internal } from '@/lib/api/errors'
import { parseSseStream } from '@/lib/api/sse'

export type ChatRole = 'system' | 'user' | 'assistant' | 'tool'

export type ToolCall = {
  id: string
  type: 'function'
  function: {
    name: string
    /** JSON-encoded arguments string, exactly as the model produced it. */
    arguments: string
  }
}

export type ChatMessage =
  | { role: 'system' | 'user'; content: string }
  | { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] }
  | { role: 'tool'; tool_call_id: string; content: string }

export type ToolDefinition = {
  type: 'function'
  function: {
    name: string
    description: string
    /** JSON Schema object describing the parameters. */
    parameters: Record<string, unknown>
  }
}

export type OmniRouteConfig = {
  baseUrl: string
  apiKey: string
  model: string
}

/**
 * Resolve the gateway config from env. A missing API key is a server
 * misconfiguration, surfaced as a 500 ApiError (the widget renders it as
 * "chat is not configured"), never as a client error.
 */
export function getOmniRouteConfig(): OmniRouteConfig {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey || apiKey.trim().length === 0) {
    throw internal('Chat backend is not configured on this site.')
  }
  const rawBaseUrl = process.env.OPENAI_BASE_URL
  const baseUrl =
    rawBaseUrl !== undefined && rawBaseUrl.trim().length > 0
      ? rawBaseUrl.trim().replace(/\/+$/, '')
      : 'https://api.openai.com/v1'
  const rawModel = process.env.OPENAI_MODEL
  const model =
    rawModel !== undefined && rawModel.trim().length > 0 ? rawModel.trim() : 'gpt-4o-mini'
  return { baseUrl, apiKey, model }
}

export type StreamChunk =
  /** Incremental assistant text. */
  | { type: 'content'; text: string }
  /**
   * Complete tool calls from the finished upstream turn (emitted once, at the
   * end of the stream, when finish_reason is "tool_calls").
   */
  | { type: 'tool_calls'; toolCalls: ToolCall[] }
  /** Terminal chunk carrying the upstream finish reason. */
  | { type: 'finish'; finishReason: string | null }

type UpstreamToolCallDelta = {
  index: number
  id?: string
  function?: {
    name?: string
    arguments?: string
  }
}

type UpstreamChunk = {
  choices?: Array<{
    delta?: {
      content?: string | null
      tool_calls?: UpstreamToolCallDelta[]
    }
    finish_reason?: string | null
  }>
}

/**
 * Pure accumulator for streaming tool-call deltas. Upstream sends fragments
 * keyed by `index`; id/name arrive once and arguments arrive in pieces.
 */
export class ToolCallAccumulator {
  private readonly entries: ToolCall[] = []

  add(delta: UpstreamToolCallDelta): void {
    let entry = this.entries[delta.index]
    if (entry === undefined) {
      entry = { id: '', type: 'function', function: { name: '', arguments: '' } }
      this.entries[delta.index] = entry
    }
    if (delta.id !== undefined) entry.id = delta.id
    if (delta.function?.name !== undefined) entry.function.name = delta.function.name
    if (delta.function?.arguments !== undefined) {
      entry.function.arguments += delta.function.arguments
    }
  }

  /** Completed calls in arrival order; empty when the turn had no tool calls. */
  result(): ToolCall[] {
    return this.entries.filter((entry) => entry !== undefined && entry.function.name !== '')
  }
}

export const DONE_SENTINEL = '[DONE]'

/**
 * Parse one upstream SSE data payload into a choice delta view. Malformed
 * payloads (keep-alives, partial writes) yield null and are skipped rather
 * than killing the stream; the terminal finish governs the turn.
 */
export function parseUpstreamChunk(data: string): UpstreamChunk | null {
  if (data === DONE_SENTINEL) return null
  try {
    return JSON.parse(data) as UpstreamChunk
  } catch {
    return null
  }
}

export type StreamChatInput = {
  messages: ChatMessage[]
  tools?: ToolDefinition[]
  temperature?: number
  signal?: AbortSignal
}

/**
 * Stream one chat-completion turn from OmniRoute. Yields content deltas and a
 * terminal finish chunk; tool-call deltas are accumulated internally and
 * emitted as a single `tool_calls` chunk when the upstream turn ends with
 * finish_reason "tool_calls".
 *
 * Upstream failures become a 502 ApiError (bad gateway domain); the response
 * body snippet is kept out of the client-visible message and logged instead.
 */
export async function* streamChat(input: StreamChatInput): AsyncGenerator<StreamChunk> {
  const config = getOmniRouteConfig()
  const body: Record<string, unknown> = {
    model: config.model,
    messages: input.messages,
    stream: true,
  }
  if (input.tools !== undefined && input.tools.length > 0) {
    body.tools = input.tools
    body.tool_choice = 'auto'
  }
  if (input.temperature !== undefined) {
    body.temperature = input.temperature
  }

  let response: Response
  try {
    response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: input.signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error
    console.error('[omniroute] upstream request failed:', error)
    throw new ApiError(502, 'internal', 'Chat upstream is unreachable')
  }

  if (!response.ok || response.body === null) {
    const detail = await response.text().catch(() => '')
    console.error(`[omniroute] upstream error ${response.status}:`, detail.slice(0, 500))
    throw new ApiError(502, 'internal', 'Chat upstream returned an error')
  }

  const accumulator = new ToolCallAccumulator()
  let sawToolCallDelta = false

  /** Emit accumulated tool calls exactly once, before the terminal chunk. */
  function flushToolCalls(): StreamChunk | undefined {
    if (!sawToolCallDelta) return undefined
    sawToolCallDelta = false
    const toolCalls = accumulator.result()
    if (toolCalls.length === 0) return undefined
    return { type: 'tool_calls', toolCalls }
  }

  for await (const frame of parseSseStream(response.body)) {
    if (frame.data === DONE_SENTINEL) {
      const toolCalls = flushToolCalls()
      if (toolCalls !== undefined) yield toolCalls
      yield { type: 'finish', finishReason: null }
      continue
    }
    const payload = parseUpstreamChunk(frame.data)
    if (payload === null) continue
    const choice = payload.choices?.[0]
    if (choice === undefined) continue

    const text = choice.delta?.content
    if (typeof text === 'string' && text.length > 0) {
      yield { type: 'content', text }
    }

    const deltas = choice.delta?.tool_calls
    if (Array.isArray(deltas)) {
      for (const delta of deltas) {
        accumulator.add(delta)
        sawToolCallDelta = true
      }
    }

    if (choice.finish_reason !== undefined && choice.finish_reason !== null) {
      const toolCalls = flushToolCalls()
      if (toolCalls !== undefined) yield toolCalls
      yield { type: 'finish', finishReason: choice.finish_reason }
    }
  }
}
