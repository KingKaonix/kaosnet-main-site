// /api/v1/scheduling/services/:id (member side):
//   PATCH  — update name / description / durationMinutes / isActive.
//   DELETE — deactivate (not delete: bookings reference services with
//            restrict; upcoming bookings block deactivation with a 409).

import type { RequestHandler } from '@sveltejs/kit'

import { badRequest } from '#lib/api/errors'
import { jsonError, jsonOk, readJsonBody } from '#lib/api/envelope'
import { asRecord, optionalString, requiredString } from '#lib/api/body'
import { isUuid, requireOrgMember } from '#lib/api/org'
import { serviceAdmin } from '#lib/plugins/scheduling/service'

export const PATCH: RequestHandler = async ({ request, params }) => {
  try {
    if (!isUuid(params.id)) {
      throw badRequest('"id" must be a uuid')
    }
    const actor = await requireOrgMember(request)
    const body = asRecord(await readJsonBody(request))
    const updates: {
      name?: string
      description?: string
      durationMinutes?: number
      isActive?: boolean
    } = {}
    if (body.name !== undefined) {
      updates.name = requiredString(body, 'name', { maxLength: 200 })
    }
    if (body.description !== undefined) {
      updates.description = optionalString(body, 'description', 2000)
    }
    if (body.durationMinutes !== undefined) {
      const parsed = Number(body.durationMinutes)
      if (!Number.isInteger(parsed) || parsed < 5 || parsed > 480) {
        throw badRequest('"durationMinutes" must be an integer between 5 and 480')
      }
      updates.durationMinutes = parsed
    }
    if (body.isActive !== undefined) {
      if (typeof body.isActive !== 'boolean') {
        throw badRequest('"isActive" must be a boolean')
      }
      updates.isActive = body.isActive
    }
    await serviceAdmin.update(actor.orgId, params.id, updates)
    return jsonOk({ id: params.id, updated: true })
  } catch (error) {
    return jsonError(error)
  }
}

export const DELETE: RequestHandler = async ({ request, params }) => {
  try {
    if (!isUuid(params.id)) {
      throw badRequest('"id" must be a uuid')
    }
    const actor = await requireOrgMember(request)
    await serviceAdmin.deactivate(actor.orgId, params.id)
    return jsonOk({ id: params.id, deactivated: true })
  } catch (error) {
    return jsonError(error)
  }
}
