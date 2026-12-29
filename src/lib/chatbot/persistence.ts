// Chatbot conversation persistence (plan §7 Phase 2).
//
// The server owns conversation history: the widget sends only the latest
// visitor message plus the conversation id (if any), and this module loads,
// appends and reads back messages from the namespaced chatbot tables. Member
// endpoints read the same tables for dashboards.

import { and, desc, eq, inArray, sql } from 'drizzle-orm'

import { notFound } from '@/lib/api/errors'
import { db } from '@/lib/db/index'
import { chatbotConversations, chatbotMessages } from '@/lib/db/schema/chatbot'

export type Conversation = {
  id: string
  orgId: string
  visitorId: string
  status: string
  createdAt: Date
}

export type StoredMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  toolCalls: ToolAuditEntry[] | null
  createdAt: Date
}

/** Audit trail of tools an assistant turn executed (jsonb column). */
export type ToolAuditEntry = {
  name: string
  arguments: string
  result: unknown
}

export type OrgConversationSummary = {
  id: string
  visitorId: string
  status: string
  createdAt: Date
  updatedAt: Date
  messageCount: number
}

/**
 * Resolve the conversation for an incoming visitor message. When
 * `conversationId` is given it must exist, belong to this org and match the
 * visitor id (a leaked id from another org/visitor is a 404, not a leak);
 * otherwise a fresh conversation is created.
 */
export async function resolveConversation(input: {
  orgId: string
  visitorId: string
  conversationId?: string
}): Promise<Conversation> {
  if (input.conversationId !== undefined) {
    const rows = await db
      .select()
      .from(chatbotConversations)
      .where(
        and(
          eq(chatbotConversations.id, input.conversationId),
          eq(chatbotConversations.accountId, input.orgId),
        ),
      )
      .limit(1)
    const row = rows[0]
    if (row === undefined || row.visitorId !== input.visitorId) {
      throw notFound('Conversation not found')
    }
    await db
      .update(chatbotConversations)
      .set({ updatedAt: new Date() })
      .where(eq(chatbotConversations.id, row.id))
    return {
      id: row.id,
      orgId: row.accountId,
      visitorId: row.visitorId,
      status: row.status,
      createdAt: row.createdAt,
    }
  }

  const rows = await db
    .insert(chatbotConversations)
    .values({ accountId: input.orgId, visitorId: input.visitorId })
    .returning()
  const row = rows[0]
  return {
    id: row.id,
    orgId: row.accountId,
    visitorId: row.visitorId,
    status: row.status,
    createdAt: row.createdAt,
  }
}

export async function appendMessage(input: {
  orgId: string
  conversationId: string
  role: 'user' | 'assistant'
  content: string
  toolCalls?: ToolAuditEntry[]
}): Promise<StoredMessage> {
  const rows = await db
    .insert(chatbotMessages)
    .values({
      accountId: input.orgId,
      conversationId: input.conversationId,
      role: input.role,
      content: input.content,
      toolCalls: input.toolCalls ?? null,
    })
    .returning()
  const row = rows[0]
  return {
    id: row.id,
    role: row.role as 'user' | 'assistant',
    content: row.content,
    toolCalls: (row.toolCalls as ToolAuditEntry[] | null) ?? null,
    createdAt: row.createdAt,
  }
}

/** Full message history for a conversation, oldest first. */
export async function getConversationMessages(
  orgId: string,
  conversationId: string,
): Promise<StoredMessage[]> {
  const rows = await db
    .select()
    .from(chatbotMessages)
    .where(
      and(eq(chatbotMessages.conversationId, conversationId), eq(chatbotMessages.accountId, orgId)),
    )
    .orderBy(chatbotMessages.createdAt)
  return rows.map((row) => ({
    id: row.id,
    role: row.role as 'user' | 'assistant',
    content: row.content,
    toolCalls: (row.toolCalls as ToolAuditEntry[] | null) ?? null,
    createdAt: row.createdAt,
  }))
}

/** Org conversation list for member dashboards (newest activity first). */
export async function listOrgConversations(
  orgId: string,
  limit = 50,
): Promise<OrgConversationSummary[]> {
  const conversations = await db
    .select()
    .from(chatbotConversations)
    .where(eq(chatbotConversations.accountId, orgId))
    .orderBy(desc(chatbotConversations.updatedAt))
    .limit(limit)
  if (conversations.length === 0) return []

  // One grouped count for the whole page instead of a per-conversation query.
  const counts = await db
    .select({
      conversationId: chatbotMessages.conversationId,
      count: sql<number>`count(*)::int`,
    })
    .from(chatbotMessages)
    .where(
      inArray(
        chatbotMessages.conversationId,
        conversations.map((c) => c.id),
      ),
    )
    .groupBy(chatbotMessages.conversationId)
  const countByConversation = new Map(counts.map((row) => [row.conversationId, row.count]))

  return conversations.map((conversation) => ({
    id: conversation.id,
    visitorId: conversation.visitorId,
    status: conversation.status,
    createdAt: conversation.createdAt,
    updatedAt: conversation.updatedAt,
    messageCount: countByConversation.get(conversation.id) ?? 0,
  }))
}

/** Fetch one conversation for a member endpoint; org-scoped, 404 otherwise. */
export async function getOrgConversation(
  orgId: string,
  conversationId: string,
): Promise<Conversation> {
  const rows = await db
    .select()
    .from(chatbotConversations)
    .where(
      and(eq(chatbotConversations.id, conversationId), eq(chatbotConversations.accountId, orgId)),
    )
    .limit(1)
  const row = rows[0]
  if (row === undefined) {
    throw notFound('Conversation not found')
  }
  return {
    id: row.id,
    orgId: row.accountId,
    visitorId: row.visitorId,
    status: row.status,
    createdAt: row.createdAt,
  }
}
