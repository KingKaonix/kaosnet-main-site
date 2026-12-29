// Better Auth endpoint (plan §7 Phase 0). Every /api/auth/* request is
// handled by the Better Auth instance; magic-link sign-in, sessions and
// account management all live under this route.
//
// Uses an explicit API route instead of the hooks.server.ts +
// svelteKitHandler pattern because that pattern needs the `$app/*` virtual
// modules, which require `svelte-kit sync` output (see the kit/vite peer
// drift follow-up). This route type-checks against the real package types.

import type { RequestHandler } from '@sveltejs/kit'

import { getAuth } from '#lib/auth'

function handleAuth({ request }: { request: Request }): Response | Promise<Response> {
  return getAuth().handler(request)
}

export const GET: RequestHandler = handleAuth
export const POST: RequestHandler = handleAuth
export const PUT: RequestHandler = handleAuth
export const PATCH: RequestHandler = handleAuth
export const DELETE: RequestHandler = handleAuth
