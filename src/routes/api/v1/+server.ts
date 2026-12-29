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
    ],
  })
