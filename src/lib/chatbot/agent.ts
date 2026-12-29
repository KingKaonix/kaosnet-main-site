// Chatbot agent loop (plan §7 Phase 2: "Streaming + tool-calling via
// OmniRoute /v1/chat/completions").
//
// One visitor turn = one agent run: send the conversation history plus the
// system prompt to OmniRoute with the tool suite attached; stream content
// deltas straight through to the caller; when the model requests tool calls,
// execute them against the org's data (src/lib/chatbot/tools.ts), append the
// results as tool messages, and continue the loop until the model produces a
// final text answer or the iteration cap hits.
//
// The loop is an async generator of AgentEvents so the HTTP layer can forward
// deltas to the widget as SSE without buffering the whole turn.

import { streamChat } from '@/lib/ai/omniroute'
import type { ChatMessage, ToolCall } from '@/lib/ai/omniroute'
import { CHATBOT_TOOLS, executeToolCall } from '@/lib/chatbot/tools'
import type { ToolAuditEntry } from '@/lib/chatbot/persistence'

/** Safety cap: how many tool rounds one visitor turn may trigger. */
export const MAX_TOOL_ITERATIONS = 4

export function buildSystemPrompt(orgName: string): string {
  return [
    `You are the assistant for ${orgName}, a digital services agency.`,
    '',
    'Help visitors with questions about the site and its services. Be concise,',
    'friendly and practical. If you do not know something, say so and offer to',
    'help the visitor get in touch. Never invent pricing, features, availability',
    'or contact details.',
    '',
    'You have tools. Use capture_lead when a visitor wants a callback, demo or',
    'quote, book_appointment when they ask for a call or meeting, escalate when',
    'they are upset, out of scope, or explicitly ask for a person, and',
    'show_case_study when they want proof of past results. Only call a tool with',
    'values the visitor actually provided; ask for anything missing.',
  ].join('\n')
}

export type AgentEvent =
  | { type: 'delta'; text: string }
  | { type: 'tool'; name: string }
  | {
      type: 'done'
      content: string
      toolAudit: ToolAuditEntry[]
      /** True when the iteration cap ended the run before a final answer. */
      truncated: boolean
    }

/** Convert persisted messages into upstream chat messages (drop audit-only data). */
export function toChatMessages(
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
): ChatMessage[] {
  return history.map((message) => ({
    role: message.role,
    content: message.content,
  }))
}

export type RunAgentInput = {
  orgId: string
  orgName: string
  history: ChatMessage[]
  signal?: AbortSignal
}

/**
 * Run one visitor turn. Yields content deltas as they stream, a `tool` event
 * for each executed tool call, and exactly one terminal `done` event carrying
 * the final text and the audit trail of tools executed during the turn.
 */
export async function* runAgent(input: RunAgentInput): AsyncGenerator<AgentEvent> {
  const conversation: ChatMessage[] = [
    { role: 'system', content: buildSystemPrompt(input.orgName) },
    ...input.history,
  ]
  const toolAudit: ToolAuditEntry[] = []

  for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
    let finalText = ''
    let toolCalls: ToolCall[] = []

    // eslint-disable-next-line eslint/no-await-in-loop -- each upstream turn is consumed sequentially; the loop is the agent protocol
    for await (const chunk of streamChat({
      messages: conversation,
      tools: CHATBOT_TOOLS,
      temperature: 0.5,
      signal: input.signal,
    })) {
      switch (chunk.type) {
        case 'content':
          finalText += chunk.text
          yield { type: 'delta', text: chunk.text }
          break
        case 'tool_calls':
          toolCalls = chunk.toolCalls
          break
        case 'finish':
          break
      }
    }

    if (toolCalls.length === 0) {
      yield { type: 'done', content: finalText, toolAudit, truncated: false }
      return
    }

    // Feed the assistant turn (including its tool requests) back in, then
    // execute each call and append the result as a tool message.
    conversation.push({
      role: 'assistant',
      content: finalText.length > 0 ? finalText : null,
      tool_calls: toolCalls,
    })

    for (const call of toolCalls) {
      yield { type: 'tool', name: call.function.name }
      // eslint-disable-next-line eslint/no-await-in-loop -- tools run in call order so the audit trail and DB writes stay deterministic
      const result = await executeToolCall(input.orgId, call)
      toolAudit.push({
        name: call.function.name,
        arguments: call.function.arguments,
        result,
      })
      conversation.push({
        role: 'tool',
        tool_call_id: call.id,
        content: JSON.stringify(result),
      })
    }

    if (iteration === MAX_TOOL_ITERATIONS - 1) {
      // The cap is reached and tools were just executed: no round remains for
      // the model to produce a final text answer. Surface what streamed.
      yield { type: 'done', content: finalText, toolAudit, truncated: true }
      return
    }
  }
}
