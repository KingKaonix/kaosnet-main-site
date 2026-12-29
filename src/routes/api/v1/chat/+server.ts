// POST /api/v1/chat: visitor chat with the org's AI chatbot
// (plan §7 Phase 2 reference product, end to end).
//
// Public and org-scoped: the embed widget on any customer site posts the
// visitor's latest message with the org id and a persistent visitor id; the
// server resolves the active org, persists the turn (chatbot tables), runs
// the agent loop against OmniRoute (streaming + tool-calling), and streams the
// reply back as Server-Sent Events. The model API key never leaves the
// server.
//
// SSE events on the wire:
//   event: delta  data: {"text":"..."}            incremental assistant text
//   event: tool   data: {"name":"capture_lead"}  a tool executed mid-turn
//   event: done   data: {"conversationId","messageId","truncated"}
//   event: error  data: {"code","message"}       mid-stream failure
//
// Failures before the stream opens (bad body, unknown org, unconfigured
// backend) answer with the standard JSON error envelope instead.

import type { RequestHandler } from '@sveltejs/kit'

import { ApiError } from '#lib/api/errors'
import { jsonError, readJsonBody } from '#lib/api/envelope'
import { asRecord, optionalUuid, requiredString } from '#lib/api/body'
import { requireActiveOrg } from '#lib/api/org'
import { formatSseFrame } from '#lib/api/sse'
import type { SseFrame } from '#lib/api/sse'
import { getOmniRouteConfig } from '#lib/ai/omniroute'
import { runAgent, toChatMessages } from '#lib/chatbot/agent'
import type { ToolAuditEntry } from '#lib/chatbot/persistence'
import {
  appendMessage,
  getConversationMessages,
  resolveConversation,
} from '#lib/chatbot/persistence'

// The widget embeds on arbitrary customer origins, so the public chat
// endpoint answers CORS preflights and allows any origin (no cookies, no
// credentials: auth is the org id in the body, not a session).
const CORS_HEADERS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
}

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

export const POST: RequestHandler = async ({ request }) => {
  try {
    const body = asRecord(await readJsonBody(request))
    const orgId = requiredString(body, 'orgId', { maxLength: 64 })
    const visitorId = requiredString(body, 'visitorId', { maxLength: 128 })
    const message = requiredString(body, 'message', { maxLength: 8000 })
    const conversationId = optionalUuid(body, 'conversationId')

    const org = await requireActiveOrg(orgId)
    // Pre-check the upstream config so a missing key answers a JSON 500 here
    // instead of opening a stream that can only fail.
    getOmniRouteConfig()

    const conversation = await resolveConversation({ orgId: org.id, visitorId, conversationId })
    await appendMessage({
      orgId: org.id,
      conversationId: conversation.id,
      role: 'user',
      content: message,
    })
    const history = await getConversationMessages(org.id, conversation.id)

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const encoder = new TextEncoder()
        const send = (frame: SseFrame) => {
          controller.enqueue(encoder.encode(formatSseFrame(frame)))
        }
        try {
          for await (const event of runAgent({
            orgId: org.id,
            orgName: org.name,
            history: toChatMessages(history),
            signal: request.signal,
          })) {
            if (event.type === 'delta') {
              send({ event: 'delta', data: JSON.stringify({ text: event.text }) })
            } else if (event.type === 'tool') {
              send({ event: 'tool', data: JSON.stringify({ name: event.name }) })
            } else {
              const toolAudit: ToolAuditEntry[] = event.toolAudit
              const assistant = await appendMessage({
                orgId: org.id,
                conversationId: conversation.id,
                role: 'assistant',
                content: event.content,
                toolCalls: toolAudit.length > 0 ? toolAudit : undefined,
              })
              send({
                event: 'done',
                data: JSON.stringify({
                  conversationId: conversation.id,
                  messageId: assistant.id,
                  truncated: event.truncated,
                }),
              })
            }
          }
        } catch (error) {
          // The response is already a stream; report the failure as a final
          // error frame. ApiError messages are client-safe by construction.
          const code = error instanceof ApiError ? error.code : 'internal'
          const message = error instanceof ApiError ? error.message : 'Internal server error'
          if (!(error instanceof ApiError)) {
            console.error('[api/v1/chat] stream failed:', error)
          }
          send({ event: 'error', data: JSON.stringify({ code, message }) })
        } finally {
          controller.close()
        }
      },
      cancel() {
        // Client went away; request.signal aborts the upstream fetch inside
        // the agent loop. Nothing else to release.
      },
    })

    return new Response(stream, {
      headers: {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-store, no-transform',
        connection: 'keep-alive',
        'x-accel-buffering': 'no',
        ...CORS_HEADERS,
      },
    })
  } catch (error) {
    return jsonError(error, { headers: CORS_HEADERS })
  }
}
