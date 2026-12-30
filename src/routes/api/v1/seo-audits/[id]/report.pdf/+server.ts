// GET /api/v1/seo-audits/:id/report.pdf: the paywalled full audit PDF
// (plan §7 Phase 3: "free teaser → paywalled PDF via pdfkit"). Member,
// org-scoped. Gated behind the Phase 4 billing entitlement: until
// subscriptions land, every call answers 402 payment_required. When
// hasProductEntitlement flips, the stored report content renders to PDF
// with no other changes.

import { and, eq } from 'drizzle-orm'
import type { RequestHandler } from '@sveltejs/kit'

import { badRequest, notFound, paymentRequired } from '#lib/api/errors'
import { jsonError } from '#lib/api/envelope'
import { isUuid, requireOrgMember } from '#lib/api/org'
import { db } from '#lib/db/index'
import { accounts } from '#lib/db/schema/identity'
import { audits, reports as reportTable } from '#lib/db/schema/flywheel'
import { hasProductEntitlement, PAYWALL_HINT } from '#lib/billing/entitlements'
import { renderAuditPdf } from '#lib/plugins/seo-audit/pdf'
import type { AuditResult } from '#lib/plugins/seo-audit/checks'

export const GET: RequestHandler = async ({ request, params }) => {
  try {
    if (!isUuid(params.id)) {
      throw badRequest('"id" must be a uuid')
    }
    const actor = await requireOrgMember(request)
    const auditRows = await db
      .select()
      .from(audits)
      .where(and(eq(audits.id, params.id), eq(audits.scopeType, 'seo')))
      .limit(1)
    const audit = auditRows[0]
    if (audit === undefined || audit.accountId !== actor.orgId) {
      throw notFound('Unknown audit')
    }

    if (!hasProductEntitlement(actor.orgId, 'deep-seo-audit')) {
      throw paymentRequired(
        'The full audit report is a paid artifact. Billing arrives with Phase 4.',
        PAYWALL_HINT,
      )
    }

    if (audit.status !== 'completed' || audit.results === null) {
      throw badRequest('This audit has not completed; no report exists yet')
    }
    const reportRows = await db
      .select({ content: reportTable.content })
      .from(reportTable)
      .where(eq(reportTable.auditId, audit.id))
      .orderBy(reportTable.createdAt)
      .limit(1)
    const content = reportRows[0]?.content as AuditResult | undefined
    if (content === undefined) {
      throw notFound('No report content stored for this audit')
    }
    const orgRows = await db
      .select({ name: accounts.name })
      .from(accounts)
      .where(eq(accounts.id, actor.orgId))
      .limit(1)

    const pdf = await renderAuditPdf(content, orgRows[0]?.name ?? 'Kaosnet')
    // Buffer is not a BodyInit under the DOM typings; hand over the bytes.
    return new Response(new Uint8Array(pdf), {
      headers: {
        'content-type': 'application/pdf',
        'content-disposition': `inline; filename="seo-audit-${params.id}.pdf"`,
        'cache-control': 'no-store',
      },
    })
  } catch (error) {
    return jsonError(error)
  }
}
