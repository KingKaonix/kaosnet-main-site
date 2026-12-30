// GET /api/v1/templates/:id/source: the paywalled generated source code
// (plan §7 Phase 3: "source code paywalled"). The artifact is gated behind
// the Phase 4 billing entitlement: until subscriptions land, every call
// answers 402 payment_required with the paywall hint. When Phase 4 flips
// hasProductEntitlement(), this route generates the source from the demo's
// preview tokens without further changes.

import { eq } from 'drizzle-orm'
import type { RequestHandler } from '@sveltejs/kit'

import { badRequest, notFound, paymentRequired } from '#lib/api/errors'
import { jsonError } from '#lib/api/envelope'
import { isUuid, requireOrgMember } from '#lib/api/org'
import { db } from '#lib/db/index'
import { templateDemos } from '#lib/db/schema/templates'
import { hasProductEntitlement, PAYWALL_HINT } from '#lib/billing/entitlements'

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
      throw notFound('Unknown demo')
    }

    if (!hasProductEntitlement(actor.orgId, 'site-template-generator')) {
      throw paymentRequired(
        'The generated source code is a paid artifact. Billing arrives with Phase 4.',
        PAYWALL_HINT,
      )
    }

    // Phase 4 path: the source generator consumes the stored preview tokens.
    // Kept as a documented seam so flipping the entitlement is the only
    // change needed when billing lands.
    throw notFound('Source generator not implemented yet')
  } catch (error) {
    return jsonError(error)
  }
}
