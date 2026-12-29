import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'

import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

import * as schema from './schema'

type AppDatabase = PostgresJsDatabase<typeof schema>

let instance: AppDatabase | undefined

function connect(): AppDatabase {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL is required')
  }
  // postgres.js opens the connection on first query, so constructing the
  // client here is cheap; only a missing/invalid DATABASE_URL can fail.
  instance ??= drizzle(postgres(connectionString), { schema })
  return instance
}

/**
 * Lazy Drizzle client. Importing this module must not require a live database:
 * SvelteKit's build-time route analysis, type checking, and DB-less unit tests
 * all import it transitively (auth route → #lib/auth → this module). The
 * client is created on first use, so a missing DATABASE_URL surfaces as a
 * clear error on the first actual query instead of at import time.
 */
export const db: AppDatabase = new Proxy({} as AppDatabase, {
  get(_target, prop) {
    const target = connect()
    const value = Reflect.get(target, prop, target)
    // Bind methods to the real client so `this` inside Drizzle resolves
    // against it rather than the proxy.
    return typeof value === 'function' ? value.bind(target) : value
  },
})
