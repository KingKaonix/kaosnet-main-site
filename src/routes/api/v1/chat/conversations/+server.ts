// GET /api/v1/chat/conversations: org conversation list for member
// dashboards (plan §7 Phase 2 authenticated API). Requires a Better Auth
// session and an org membership; ?orgId= selects among memberships.

import type { RequestHandler } from '@sveltejs/kit'

import { jsonError, jsonOk } from '#lib/api/envelope'
import { optionalUuidParam } from '#lib/api/body'
import { requireOrgMember } from '#lib/api/org'
import { listOrgConversations } from '#lib/chatbot/persistence'

export const GET: RequestHandler = async ({ request, url }) => {
  try {
    const actor = await requireOrgMember(request, optionalUuidParam(url, 'orgId'))
    const conversations = await listOrgConversations(actor.orgId)
    return jsonOk({
      orgId: actor.orgId,
      conversations: conversations.map((conversation) => ({
        id: conversation.id,
        visitorId: conversation.visitorId,
        status: conversation.status,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
        messageCount: conversation.messageCount,
      })),
    })
  } catch (error) {
    return jsonError(error)
  }
}
