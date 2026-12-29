// Chatbot product tables (plan §7 Phase 2 reference product).
//
// The AI Chatbot plugin's data model (src/lib/plugins/contract.ts manifest
// convention: namespace `chatbot`, tables `conversations` + `messages`) is
// materialised here with the namespace prefix the contract requires, and every
// row is org-scoped via `account_id` like the rest of the flywheel domain.
//
// Visitors are anonymous: the embed widget keeps a persistent visitor id
// (localStorage) and sends it with each message. A conversation groups one
// visitor's messages within one org; member dashboards query by org.

import { pgTable, uuid, text, timestamp, index, jsonb } from 'drizzle-orm/pg-core'

import { accounts } from './identity'

export const chatbotConversations = pgTable(
  'chatbot_conversations',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    // Anonymous visitor token from the embed widget; opaque to the server.
    visitorId: text('visitor_id').notNull(),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('chatbot_conversations_account_id_idx').on(table.accountId),
    accountVisitorIdx: index('chatbot_conversations_account_visitor_idx').on(
      table.accountId,
      table.visitorId,
    ),
  }),
)

export const chatbotMessages = pgTable(
  'chatbot_messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => chatbotConversations.id, { onDelete: 'cascade' }),
    // 'user' | 'assistant'; tool traffic stays server-side (audit only).
    role: text('role').notNull(),
    content: text('content').notNull(),
    // Assistant turns only: [{ name, arguments, result }] for auditing what
    // the agent did mid-conversation. Null for user turns.
    toolCalls: jsonb('tool_calls'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('chatbot_messages_account_id_idx').on(table.accountId),
    conversationIdx: index('chatbot_messages_conversation_id_idx').on(table.conversationId),
    conversationCreatedIdx: index('chatbot_messages_conversation_created_idx').on(
      table.conversationId,
      table.createdAt,
    ),
  }),
)
