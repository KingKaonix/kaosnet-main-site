// GET /api/v1/seo-audits/:id: one audit with its full check results and
// report content (member, org-scoped; another org's id is a 404).

import { and, eq } from 'drizzle-orm'
import type { RequestHandler } from '@sveltejs/kit'

import { badRequest, notFound } from '#lib/api/errors'
import { jsonError, jsonOk } from '#lib/api/envelope'
import { isUuid, requireOrgMember } from '#lib/api/org'
import { db } from '#lib/db/index'
import { audits, reports } from '#lib/db/schema/flywheel'

export const GET: RequestHandler = async ({ request, params }) => {
  try {
    if (!isUuid(params.id)) {
      throw badRequest('"id" must be a uuid')
    }
    const actor = await requireOrgMember(request)
    const rows = await db
      .select()
      .from(audits)
      .where(and(eq(audits.id, params.id), eq(audits.scopeType, 'seo')))
      .limit(1)
    const audit = rows[0]
    if (audit === undefined || audit.accountId !== actor.orgId) {
      throw notFound('Unknown audit')
    }
    const reportRows = await db
      .select({ id: reports.id, title: reports.title, content: reports.content })
      .from(reports)
      .where(eq(reports.auditId, audit.id))
      .orderBy(reports.createdAt)
      .limit(1)

    return jsonOk({
      audit: {
        id: audit.id,
        status: audit.status,
        params: audit.params,
        results: audit.results,
        createdAt: audit.createdAt.toISOString(),
      },
      report: reportRows[0] ?? null,
    })
  } catch (error) {
    return jsonError(error)
  }
}
