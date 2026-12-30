// GET /api/v1/templates/:id: one demo with its preview tokens (member,
// org-scoped; another org's id is a 404).

import { eq } from 'drizzle-orm'
import type { RequestHandler } from '@sveltejs/kit'

import { badRequest, notFound } from '#lib/api/errors'
import { jsonError, jsonOk } from '#lib/api/envelope'
import { isUuid, requireOrgMember } from '#lib/api/org'
import { db } from '#lib/db/index'
import { templateDemos } from '#lib/db/schema/templates'

export const GET: RequestHandler = async ({ request, params }) => {
  try {
    if (!isUuid(params.id)) {
      throw badRequest('"id" must be a uuid')
    }
    const actor = await requireOrgMember(request)
    const rows = await db
      .select()
      .from(templateDemos)
      .where(eq(templateDemos.id, params.id))
      .limit(1)
    const row = rows[0]
    if (row === undefined || row.accountId !== actor.orgId) {
      // Unknown and other-org ids answer the same 404 (no existence leak).
      throw notFound('Unknown demo')
    }
    return jsonOk({
      demo: {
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
      },
    })
  } catch (error) {
    return jsonError(error)
  }
}
