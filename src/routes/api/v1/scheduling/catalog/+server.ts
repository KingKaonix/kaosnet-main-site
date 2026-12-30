// GET /api/v1/scheduling/catalog: the org's bookable services with their
// weekly availability windows. Public and org-scoped (the booking embed on a
// customer site calls it with ?orgId=), so it answers CORS preflights like
// the chat endpoint.

import type { RequestHandler } from '@sveltejs/kit'

import { jsonError, jsonOk } from '#lib/api/envelope'
import { requireActiveOrg } from '#lib/api/org'
import { badRequest } from '#lib/api/errors'
import { listCatalog } from '#lib/plugins/scheduling/service'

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
    if (orgId === null || orgId.trim().length === 0) {
      throw badRequest('"orgId" query parameter is required')
    }
    const org = await requireActiveOrg(orgId.trim())
    const services = await listCatalog(org.id)
    return jsonOk({ orgId: org.id, orgName: org.name, services }, { headers: CORS_HEADERS })
  } catch (error) {
    return jsonError(error, { headers: CORS_HEADERS })
  }
}
