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

export const auth = betterAuth({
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