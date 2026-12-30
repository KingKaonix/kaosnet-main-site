// /api/v1/templates: the site template generator (plan §7 Phase 3:
// URL → scrape → demo; demo lives in the member profile area).
//   POST — member: scrape a URL and store the demo. Body: { url }. The
//          fetch is SSRF-guarded, redirect/size/timeout capped (see
//          src/lib/plugins/template-generator/scraper.ts); extraction feeds
//          the preview tokens the demo page renders.
//   GET  — member: the org's demos, newest first. Optional ?orgId=.

import { desc, eq } from 'drizzle-orm'
import type { RequestHandler } from '@sveltejs/kit'

import { jsonError, jsonOk, readJsonBody } from '#lib/api/envelope'
import { asRecord, requiredString } from '#lib/api/body'
import { db } from '#lib/db/index'
import { templateDemos } from '#lib/db/schema/templates'
import { requireOrgMember } from '#lib/api/org'
import {
  extractPageData,
  fetchHtml,
  generatePreview,
} from '#lib/plugins/template-generator/scraper'

function serializeDemo(row: typeof templateDemos.$inferSelect) {
  return {
    id: row.id,
    sourceUrl: row.sourceUrl,
    status: row.status,
    title: row.title,
    metaDescription: row.metaDescription,
    faviconUrl: row.faviconUrl,
    ogImageUrl: row.ogImageUrl,
    headings: row.headings,
    colors: row.colors,
    preview: row.preview,
    error: row.error,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export const GET: RequestHandler = async ({ request, url }) => {
  try {
    const orgIdParam = url.searchParams.get('orgId')
    const actor = await requireOrgMember(request, orgIdParam ?? undefined)
    const rows = await db
      .select()
      .from(templateDemos)
      .where(eq(templateDemos.accountId, actor.orgId))
      .orderBy(desc(templateDemos.createdAt))
      .limit(100)
    return jsonOk({
      orgId: actor.orgId,
      demos: rows.map(serializeDemo),
    })
  } catch (error) {
    return jsonError(error)
  }
}

export const POST: RequestHandler = async ({ request }) => {
  try {
    const actor = await requireOrgMember(request)
    const body = asRecord(await readJsonBody(request))
    const url = requiredString(body, 'url', { maxLength: 2048 })

    const fetched = await fetchHtml(url)
    const extracted = extractPageData(fetched.html, new URL(fetched.finalUrl))
    const preview = generatePreview(extracted, fetched.finalUrl)

    const inserted = await db
      .insert(templateDemos)
      .values({
        accountId: actor.orgId,
        sourceUrl: fetched.finalUrl,
        status: 'ready',
        title: extracted.title,
        metaDescription: extracted.metaDescription,
        faviconUrl: extracted.faviconUrl,
        ogImageUrl: extracted.ogImageUrl,
        headings: extracted.headings,
        colors: extracted.colors,
        preview,
      })
      .returning()

    return jsonOk({ demo: serializeDemo(inserted[0]) }, { status: 201 })
  } catch (error) {
    return jsonError(error)
  }
}
