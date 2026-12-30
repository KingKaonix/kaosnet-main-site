// GET /api/v1/scheduling/slots: open booking slots for one service over the
// next N days (default 14). Public and org-scoped, CORS like the chat
// endpoint. Times are UTC (see src/lib/plugins/scheduling/service.ts).

import type { RequestHandler } from '@sveltejs/kit'

import { badRequest } from '#lib/api/errors'
import { jsonError, jsonOk } from '#lib/api/envelope'
import { isUuid, requireActiveOrg } from '#lib/api/org'
import { getServiceSlots } from '#lib/plugins/scheduling/service'

const CORS_HEADERS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': 'content-type',
}

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS })
}

export const GET: RequestHandler = async ({ url }) => {
  try {
    const orgId = url.searchParams.get('orgId')
    const serviceId = url.searchParams.get('serviceId')
    if (orgId === null || orgId.trim().length === 0) {
      throw badRequest('"orgId" query parameter is required')
    }
    if (serviceId === null || !isUuid(serviceId)) {
      throw badRequest('"serviceId" query parameter must be a uuid')
    }
    const daysParam = url.searchParams.get('days')
    let days = 14
    if (daysParam !== null) {
      const parsed = Number.parseInt(daysParam, 10)
      if (Number.isNaN(parsed) || parsed < 1 || parsed > 60) {
        throw badRequest('"days" must be an integer between 1 and 60')
      }
      days = parsed
    }
    const org = await requireActiveOrg(orgId.trim())
    const result = await getServiceSlots(org.id, serviceId, days)
    return jsonOk(
      {
        orgId: org.id,
        service: result.service,
        slots: result.slots,
      },
      { headers: CORS_HEADERS },
    )
  } catch (error) {
    return jsonError(error, { headers: CORS_HEADERS })
  }
}
