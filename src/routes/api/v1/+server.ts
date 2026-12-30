// API v1 catalog (plan §7 Phase 2: "Versioned, documented, authenticated
// API"). The root of the versioned surface answers with the endpoint index;
// the full contract (payloads, SSE events, auth) lives in docs/api-v1.md.

import type { RequestHandler } from '@sveltejs/kit'

import { jsonOk } from '#lib/api/envelope'

export const GET: RequestHandler = () =>
  jsonOk({
    version: 'v1',
    endpoints: [
      {
        method: 'GET',
        path: '/api/v1',
        auth: 'none',
        description: 'This endpoint catalog.',
      },
      {
        method: 'POST',
        path: '/api/v1/chat',
        auth: 'none (org-scoped public)',
        description:
          'Visitor chat with the org AI chatbot. Streams Server-Sent Events ' +
          '(delta / tool / done / error). Body: { orgId, visitorId, message, ' +
          'conversationId? }.',
      },
      {
        method: 'GET',
        path: '/api/v1/me',
        auth: 'session',
        description: 'The authenticated user and their org memberships.',
      },
      {
        method: 'GET',
        path: '/api/v1/chat/conversations',
        auth: 'session + org membership',
        description:
          'The org chatbot conversations, newest activity first. Optional ' +
          '?orgId= selects the membership.',
      },
      {
        method: 'GET',
        path: '/api/v1/chat/conversations/:id',
        auth: 'session + org membership',
        description: 'One conversation with its full message history.',
      },
      {
        method: 'GET',
        path: '/api/v1/scheduling/catalog',
        auth: 'none (org-scoped public)',
        description: 'The org bookable services with weekly availability windows. Query: ?orgId=.',
      },
      {
        method: 'GET',
        path: '/api/v1/scheduling/slots',
        auth: 'none (org-scoped public)',
        description:
          'Open booking slots for one service (UTC). Query: ?orgId=&serviceId=&days= (1-60, default 14).',
      },
      {
        method: 'POST',
        path: '/api/v1/scheduling/bookings',
        auth: 'none (org-scoped public)',
        description:
          'Create a booking request. Body: { orgId, serviceId, visitorName, ' +
          'visitorEmail, visitorPhone?, scheduledAt, notes? }. 409 on slot overlap.',
      },
      {
        method: 'GET',
        path: '/api/v1/scheduling/bookings',
        auth: 'session + org membership',
        description: 'The org bookings. Optional ?orgId=, ?status=, ?leadId=.',
      },
      {
        method: 'PATCH',
        path: '/api/v1/scheduling/bookings/:id',
        auth: 'session + org membership',
        description: 'Booking status transition. Body: { status: confirmed|cancelled|completed }.',
      },
      {
        method: 'GET',
        path: '/api/v1/scheduling/services',
        auth: 'session + org membership',
        description: 'The org scheduling services (active and inactive).',
      },
      {
        method: 'POST',
        path: '/api/v1/scheduling/services',
        auth: 'session + org membership',
        description: 'Create a service. Body: { name, description?, durationMinutes? }.',
      },
      {
        method: 'PATCH',
        path: '/api/v1/scheduling/services/:id',
        auth: 'session + org membership',
        description: 'Update a service (name, description, durationMinutes, isActive).',
      },
      {
        method: 'DELETE',
        path: '/api/v1/scheduling/services/:id',
        auth: 'session + org membership',
        description: 'Deactivate a service (409 while upcoming bookings exist).',
      },
      {
        method: 'GET',
        path: '/api/v1/scheduling/availability',
        auth: 'session + org membership',
        description: 'Weekly availability windows. Optional ?orgId=, ?serviceId=.',
      },
      {
        method: 'POST',
        path: '/api/v1/scheduling/availability',
        auth: 'session + org membership',
        description:
          'Create a window. Body: { serviceId, weekday (0=Sun..6=Sat), ' +
          'startTime "HH:MM", endTime "HH:MM" } (UTC).',
      },
      {
        method: 'DELETE',
        path: '/api/v1/scheduling/availability/:id',
        auth: 'session + org membership',
        description: 'Remove one availability window.',
      },
      {
        method: 'GET',
        path: '/api/v1/templates',
        auth: 'session + org membership',
        description: 'The org scraped template demos, newest first.',
      },
      {
        method: 'POST',
        path: '/api/v1/templates',
        auth: 'session + org membership',
        description:
          'Scrape a URL into a demo. Body: { url }. SSRF-guarded, 2 MB cap, ' +
          '15 s timeout, max 3 redirects.',
      },
      {
        method: 'GET',
        path: '/api/v1/templates/:id',
        auth: 'session + org membership',
        description: 'One demo with its preview tokens.',
      },
      {
        method: 'GET',
        path: '/api/v1/templates/:id/source',
        auth: 'session + org membership',
        description: 'Paywalled generated source (402 payment_required until Phase 4 billing).',
      },
      {
        method: 'POST',
        path: '/api/v1/seo-audits',
        auth: 'none (org-scoped public)',
        description:
          'Run a deep SEO audit on a URL. Body: { orgId, url, contact: ' +
          '{ name, email, businessName, county, website? } }. Upserts the ' +
          'lead, answers the free teaser (score + top findings).',
      },
      {
        method: 'GET',
        path: '/api/v1/seo-audits',
        auth: 'session + org membership',
        description: 'The org SEO audits, newest first.',
      },
      {
        method: 'GET',
        path: '/api/v1/seo-audits/:id',
        auth: 'session + org membership',
        description: 'One audit with full check results and report content.',
      },
      {
        method: 'GET',
        path: '/api/v1/seo-audits/:id/report.pdf',
        auth: 'session + org membership',
        description: 'Paywalled full audit PDF (402 payment_required until Phase 4 billing).',
      },
    ],
  })
