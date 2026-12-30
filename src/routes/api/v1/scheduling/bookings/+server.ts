// /api/v1/scheduling/bookings:
//   POST — public, org-scoped: a visitor books a slot (the booking embed).
//          Body: { orgId, serviceId, visitorName, visitorEmail,
//          visitorPhone?, scheduledAt, notes? }. Validated against the
//          service availability windows and existing bookings (409 on
//          overlap); raises a flywheel alert for the org.
//   GET  — session + org membership: the org's bookings. Optional
//          ?orgId=, ?status=, ?leadId=.

import type { RequestHandler } from '@sveltejs/kit'

import { badRequest } from '#lib/api/errors'
import { jsonError, jsonOk, readJsonBody } from '#lib/api/envelope'
import { asRecord, optionalString, requiredString } from '#lib/api/body'
import { isUuid, requireActiveOrg, requireOrgMember } from '#lib/api/org'
import { createBooking, listBookings } from '#lib/plugins/scheduling/service'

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
    const serviceId = requiredString(body, 'serviceId', { maxLength: 64 })
    const visitorName = requiredString(body, 'visitorName', { maxLength: 200 })
    const visitorEmail = requiredString(body, 'visitorEmail', { maxLength: 320 }).toLowerCase()
    const visitorPhone = optionalString(body, 'visitorPhone', 40)
    const scheduledAt = requiredString(body, 'scheduledAt', { maxLength: 40 })
    const notes = optionalString(body, 'notes', 2000)

    if (!EMAIL_PATTERN.test(visitorEmail)) {
      throw badRequest('"visitorEmail" must be a valid email address')
    }
    if (!isUuid(serviceId)) {
      throw badRequest('"serviceId" must be a uuid')
    }

    const org = await requireActiveOrg(orgId)
    const booking = await createBooking({
      orgId: org.id,
      serviceId,
      visitorName,
      visitorEmail,
      visitorPhone,
      scheduledAt,
      notes,
    })
    return jsonOk(
      {
        id: booking.id,
        startsAt: booking.startsAt,
        endsAt: booking.endsAt,
        status: 'pending',
        message: 'Booking request received. The team will confirm shortly.',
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
    const status = url.searchParams.get('status') ?? undefined
    const leadId = url.searchParams.get('leadId') ?? undefined
    if (leadId !== undefined && !isUuid(leadId)) {
      throw badRequest('"leadId" must be a uuid')
    }
    const bookings = await listBookings(actor.orgId, { status, leadId })
    return jsonOk({
      orgId: actor.orgId,
      bookings: bookings.map((booking) => ({
        ...booking,
        scheduledAt: booking.scheduledAt.toISOString(),
        createdAt: booking.createdAt.toISOString(),
      })),
    })
  } catch (error) {
    return jsonError(error)
  }
}
