// Better Auth instance (plan §7 Phase 0): users, sessions, accounts and
// magic-link sign-in, persisted through the Drizzle/Postgres adapter.
//
// Schema: src/lib/db/schema/auth.ts (generated to match the adapter's
// models). The adapter resolves models from the schema passed to the Drizzle
// client in src/lib/db/index.ts.

import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { magicLink } from 'better-auth/plugins'

import { sendMagicLink } from '@/lib/auth/magic-link'
import { db } from '@/lib/db/index'
import { getSiteUrl } from '@/lib/site-url'

function createAuth() {
  return betterAuth({
    baseURL: getSiteUrl(),
    secret: process.env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, { provider: 'pg' }),
    emailAndPassword: { enabled: true },
    user: {
      additionalFields: {
        // Tenancy link: the org (identity `accounts` table) this user belongs
        // to. Nullable because magic-link sign-up happens before membership.
        accountId: { type: 'string', required: false, input: false },
      },
    },
    plugins: [magicLink({ sendMagicLink })],
  })
}

export type AuthInstance = ReturnType<typeof createAuth>

let instance: AuthInstance | undefined

/**
 * Lazily constructed Better Auth instance. `betterAuth()` validates
 * BETTER_AUTH_SECRET at configuration time, so building it at module import
 * would break SvelteKit's build-time route analysis (which imports every
 * route without runtime env). First request constructs it; a missing secret
 * then surfaces as a clear error on that request, not during builds.
 *
 * The instance type is inferred from createAuth() rather than
 * ReturnType<typeof betterAuth>: betterAuth() is generic over the options
 * object, and Auth<T> is invariant in T, so the default-generic instantiation
 * does not accept the concrete literal-options result.
 */
export function getAuth(): AuthInstance {
  instance ??= createAuth()
  return instance
}
