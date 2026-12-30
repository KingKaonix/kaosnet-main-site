// Site template generator tables (plan §7 Phase 3: URL → scrape → demo).
// The template-generator plugin (src/lib/plugins/template-generator) owns
// these. One row per scraped demo: the source URL, what was extracted from
// the page (title, meta, headings, colors), and the generated preview
// tokens the demo page renders. The generated source code itself is a
// paywalled artifact (Phase 4 billing unlocks it) and is not stored here.

import { pgTable, uuid, text, timestamp, index, jsonb } from 'drizzle-orm/pg-core'

import { accounts } from './identity'

export const templateDemos = pgTable(
  'template_demos',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'cascade' }),
    sourceUrl: text('source_url').notNull(),
    // 'ready' | 'failed'
    status: text('status').notNull().default('ready'),
    title: text('title'),
    metaDescription: text('meta_description'),
    faviconUrl: text('favicon_url'),
    ogImageUrl: text('og_image_url'),
    // [{ level, text }] heading outline extracted from the page.
    headings: jsonb('headings').default('[]'),
    // { primary, secondary, accent, background, text } color hints.
    colors: jsonb('colors').default('{}'),
    // Generated preview tokens (hero copy, sections, palette) the demo
    // page renders as the customer's site preview.
    preview: jsonb('preview').default('{}'),
    // Failure detail when status = 'failed' (fetch/parse error, SSRF block).
    error: text('error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    accountIdx: index('template_demos_account_id_idx').on(table.accountId),
    statusIdx: index('template_demos_status_idx').on(table.accountId, table.status),
  }),
)
