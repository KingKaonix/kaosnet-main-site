// DELETE /api/v1/scheduling/availability/:id: member-side removal of one
// weekly availability window.

import type { RequestHandler } from '@sveltejs/kit'

import { badRequest } from '#lib/api/errors'
import { jsonError, jsonOk } from '#lib/api/envelope'
import { isUuid, requireOrgMember } from '#lib/api/org'
import { availabilityAdmin } from '#lib/plugins/scheduling/service'

export const DELETE: RequestHandler = async ({ request, params }) => {
  try {
    if (!isUuid(params.id)) {
      throw badRequest('"id" must be a uuid')
    }
    const actor = await requireOrgMember(request)
    await availabilityAdmin.remove(actor.orgId, params.id)
    return jsonOk({ id: params.id, deleted: true })
  } catch (error) {
    return jsonError(error)
  }
}
