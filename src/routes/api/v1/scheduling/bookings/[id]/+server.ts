// PATCH /api/v1/scheduling/bookings/:id: member-side booking status
// transition (confirm / cancel / complete). Cancelled and completed bookings
// are terminal.

import type { RequestHandler } from '@sveltejs/kit'

import { badRequest } from '#lib/api/errors'
import { jsonError, jsonOk, readJsonBody } from '#lib/api/envelope'
import { asRecord, requiredString } from '#lib/api/body'
import { isUuid, requireOrgMember } from '#lib/api/org'
import { setBookingStatus } from '#lib/plugins/scheduling/service'

const STATUSES = ['confirmed', 'cancelled', 'completed'] as const

export const PATCH: RequestHandler = async ({ request, params }) => {
  try {
    if (!isUuid(params.id)) {
      throw badRequest('"id" must be a uuid')
    }
    const actor = await requireOrgMember(request)
    const body = asRecord(await readJsonBody(request))
    const status = requiredString(body, 'status', { maxLength: 20 })
    if (!STATUSES.includes(status as (typeof STATUSES)[number])) {
      throw badRequest(`"status" must be one of ${STATUSES.join(', ')}`)
    }
    await setBookingStatus(
      actor.orgId,
      params.id,
      status as 'confirmed' | 'cancelled' | 'completed',
    )
    return jsonOk({ id: params.id, status })
  } catch (error) {
    return jsonError(error)
  }
}
