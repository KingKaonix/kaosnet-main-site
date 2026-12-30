// /api/v1/seo-audits: the deep SEO audit product (plan §7 Phase 3:
// free teaser → paywalled PDF).
//   POST — public, org-scoped: a prospect submits their site URL plus
//          contact details (the lead-gen hook). The server upserts the
//          lead, records an `audits` row (scopeType 'seo'), fetches the
//          page (SSRF-guarded, capped — the template-generator scraper),
//          runs the check engine, stores the full results + report, raises
//          the org alert, and answers the free teaser (score + top
//          findings). The full report and PDF stay behind the Phase 4
//          paywall.
//   GET  — session + org membership: the org's SEO audits, newest first.

import { and, desc, eq, sql } from 'drizzle-orm'
import type { RequestHandler } from '@sveltejs/kit'

import { badRequest } from '#lib/api/errors'
import { jsonError, jsonOk, readJsonBody } from '#lib/api/envelope'
import { asRecord, optionalString, requiredString } from '#lib/api/body'
import { db } from '#lib/db/index'
import { alerts, audits, leads, reports } from '#lib/db/schema/flywheel'
import { requireActiveOrg, requireOrgMember } from '#lib/api/org'
import { fetchHtml } from '#lib/plugins/template-generator/scraper'
import { buildReportContent, buildTeaser, runChecks } from '#lib/plugins/seo-audit/checks'

const CORS_HEADERS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
}

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const POST: RequestHandler = async ({ request }) => {
  try {
    const body = asRecord(await readJsonBody(request))
    const orgId = requiredString(body, 'orgId', { maxLength: 64 })
    const url = requiredString(body, 'url', { maxLength: 2048 })
    const contact = asRecord(body.contact, '"contact" is required')
    const name = requiredString(contact, 'name', { maxLength: 200 })
    const email = requiredString(contact, 'email', { maxLength: 320 }).toLowerCase()
    const businessName = requiredString(contact, 'businessName', { maxLength: 300 })
    const county = requiredString(contact, 'county', { maxLength: 120 })
    const website = optionalString(contact, 'website', 2048)

    if (!EMAIL_PATTERN.test(email)) {
      throw badRequest('"contact.email" must be a valid email address')
    }

    const org = await requireActiveOrg(orgId)

    // Lead-gen hook: one lead per org + email (reuse on repeat audits).
    const existingLeads = await db
      .select({ id: leads.id })
      .from(leads)
      .where(and(eq(leads.accountId, org.id), eq(leads.email, email)))
      .limit(1)
    let leadId = existingLeads[0]?.id
    if (leadId === undefined) {
      const inserted = await db
        .insert(leads)
        .values({
          accountId: org.id,
          email,
          name,
          businessName,
          county,
          website: website ?? null,
          source: 'seo-audit',
          status: 'new',
        })
        .returning({ id: leads.id })
      leadId = inserted[0].id
    }

    const auditRows = await db
      .insert(audits)
      .values({
        accountId: org.id,
        leadId,
        scopeType: 'seo',
        status: 'running',
        params: { url, leadId },
      })
      .returning({ id: audits.id })
    const auditId = auditRows[0].id

    let fetched
    try {
      fetched = await fetchHtml(url)
    } catch (error) {
      await db
        .update(audits)
        .set({ status: 'failed', updatedAt: new Date() })
        .where(eq(audits.id, auditId))
      throw error
    }

    const result = runChecks({
      requestedUrl: url,
      finalUrl: fetched.finalUrl,
      html: fetched.html,
      byteLength: fetched.byteLength,
      contentType: fetched.contentType,
    })

    await db
      .update(audits)
      .set({ status: 'completed', results: result, updatedAt: new Date() })
      .where(eq(audits.id, auditId))

    const reportRows = await db
      .insert(reports)
      .values({
        accountId: org.id,
        auditId,
        title: `SEO Audit — ${result.meta.url}`,
        status: 'final',
        content: buildReportContent(result),
      })
      .returning({ id: reports.id })

    await db.insert(alerts).values({
      accountId: org.id,
      leadId,
      type: 'audit_complete',
      severity: result.summary.critical > 0 ? 'high' : 'info',
      message: `SEO audit complete for ${result.meta.url} (score ${result.score}/100)`,
      data: { auditId, reportId: reportRows[0].id, score: result.score },
    })

    return jsonOk(
      {
        auditId,
        reportId: reportRows[0].id,
        leadId,
        teaser: buildTeaser(result),
        fullReportLocked: true,
      },
      { headers: CORS_HEADERS },
    )
  } catch (error) {
    return jsonError(error, { headers: CORS_HEADERS })
  }
}

export const GET: RequestHandler = async ({ request, url }) => {
  try {
    const orgIdParam = url.searchParams.get('orgId')
    const actor = await requireOrgMember(request, orgIdParam ?? undefined)
    const rows = await db
      .select({
        id: audits.id,
        status: audits.status,
        url: sql<string | null>`${audits.params}->>'url'`,
        score: sql<number | null>`(${audits.results}->>'score')::int`,
        leadId: audits.leadId,
        createdAt: audits.createdAt,
      })
      .from(audits)
      .where(and(eq(audits.accountId, actor.orgId), eq(audits.scopeType, 'seo')))
      .orderBy(desc(audits.createdAt))
      .limit(100)
    return jsonOk({
      orgId: actor.orgId,
      audits: rows.map((row) => ({
        ...row,
        createdAt: row.createdAt.toISOString(),
      })),
    })
  } catch (error) {
    return jsonError(error)
  }
}
