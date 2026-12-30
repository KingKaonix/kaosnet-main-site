// /api/v1/scheduling/availability: member-side weekly availability windows.
//   GET  — windows for the org (optionally ?serviceId=).
//   POST — create a window. Body: { serviceId, weekday (0=Sun..6=Sat),
//          startTime "HH:MM", endTime "HH:MM" } (UTC wall-clock).

import type { RequestHandler } from '@sveltejs/kit'

import { badRequest } from '#lib/api/errors'
import { jsonError, jsonOk, readJsonBody } from '#lib/api/envelope'
import { asRecord, requiredString } from '#lib/api/body'
import { isUuid, requireOrgMember } from '#lib/api/org'
import { availabilityAdmin } from '#lib/plugins/scheduling/service'

export const GET: RequestHandler = async ({ request, url }) => {
  try {
    const orgIdParam = url.searchParams.get('orgId')
    const actor = await requireOrgMember(request, orgIdParam ?? undefined)
    const serviceId = url.searchParams.get('serviceId') ?? undefined
    if (serviceId !== undefined && !isUuid(serviceId)) {
      throw badRequest('"serviceId" must be a uuid')
    }
    const windows = await availabilityAdmin.list(actor.orgId, serviceId)
    return jsonOk({ orgId: actor.orgId, availability: windows })
  } catch (error) {
    return jsonError(error)
  }
}

export const POST: RequestHandler = async ({ request }) => {
  try {
    const actor = await requireOrgMember(request)
    const body = asRecord(await readJsonBody(request))
    const serviceId = requiredString(body, 'serviceId', { maxLength: 64 })
    if (!isUuid(serviceId)) {
      throw badRequest('"serviceId" must be a uuid')
    }
    if (typeof body.weekday !== 'number' || !Number.isInteger(body.weekday)) {
      throw badRequest('"weekday" must be an integer 0 (Sunday) through 6 (Saturday)')
    }
    const startTime = requiredString(body, 'startTime', { maxLength: 8 })
    const endTime = requiredString(body, 'endTime', { maxLength: 8 })
    const created = await availabilityAdmin.create(actor.orgId, {
      serviceId,
      weekday: body.weekday,
      startTime,
      endTime,
    })
    return jsonOk({ id: created.id }, { status: 201 })
  } catch (error) {
    return jsonError(error)
  }
}
