// /api/v1/scheduling/services: member-side service management.
//   GET  — the org's services (active and inactive).
//   POST — create a service. Body: { name, description?, durationMinutes? }.

import type { RequestHandler } from '@sveltejs/kit'

import { badRequest } from '#lib/api/errors'
import { jsonError, jsonOk, readJsonBody } from '#lib/api/envelope'
import { asRecord, optionalString, requiredString } from '#lib/api/body'
import { requireOrgMember } from '#lib/api/org'
import { serviceAdmin } from '#lib/plugins/scheduling/service'

export const GET: RequestHandler = async ({ request, url }) => {
  try {
    const orgIdParam = url.searchParams.get('orgId')
    const actor = await requireOrgMember(request, orgIdParam ?? undefined)
    const services = await serviceAdmin.list(actor.orgId)
    return jsonOk({
      orgId: actor.orgId,
      services: services.map((service) => ({
        id: service.id,
        name: service.name,
        description: service.description,
        durationMinutes: service.durationMinutes,
        isActive: service.isActive,
        createdAt: service.createdAt.toISOString(),
      })),
    })
  } catch (error) {
    return jsonError(error)
  }
}

export const POST: RequestHandler = async ({ request }) => {
  try {
    const actor = await requireOrgMember(request)
    const body = asRecord(await readJsonBody(request))
    const name = requiredString(body, 'name', { maxLength: 200 })
    const description = optionalString(body, 'description', 2000)
    let durationMinutes = 30
    if (body.durationMinutes !== undefined) {
      const parsed = Number(body.durationMinutes)
      if (!Number.isInteger(parsed) || parsed < 5 || parsed > 480) {
        throw badRequest('"durationMinutes" must be an integer between 5 and 480')
      }
      durationMinutes = parsed
    }
    const created = await serviceAdmin.create(actor.orgId, { name, description, durationMinutes })
    return jsonOk({ id: created.id }, { status: 201 })
  } catch (error) {
    return jsonError(error)
  }
}
