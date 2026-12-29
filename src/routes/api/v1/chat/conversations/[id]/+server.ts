// GET /api/v1/chat/conversations/:id: one conversation with full message
// history (plan §7 Phase 2 authenticated API). Org-scoped: a conversation id
// from another org is a 404, never a leak.

import type { RequestHandler } from '@sveltejs/kit'

import { jsonError, jsonOk } from '#lib/api/envelope'
import { optionalUuidParam } from '#lib/api/body'
import { requireOrgMember } from '#lib/api/org'
import { getConversationMessages, getOrgConversation } from '#lib/chatbot/persistence'

export const GET: RequestHandler = async ({ request, url, params }) => {
  try {
    const actor = await requireOrgMember(request, optionalUuidParam(url, 'orgId'))
    const conversation = await getOrgConversation(actor.orgId, params.id)
    const messages = await getConversationMessages(actor.orgId, conversation.id)
    return jsonOk({
      conversation: {
        id: conversation.id,
        visitorId: conversation.visitorId,
        status: conversation.status,
        createdAt: conversation.createdAt,
      },
      messages: messages.map((message) => ({
        id: message.id,
        role: message.role,
        content: message.content,
        toolCalls: message.toolCalls,
        createdAt: message.createdAt,
      })),
    })
  } catch (error) {
    return jsonError(error)
  }
}
