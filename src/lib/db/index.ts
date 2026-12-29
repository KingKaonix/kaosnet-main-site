import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'

import * as schema from './schema'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL is required')
}

export const sql = postgres(connectionString)

// The schema is passed to Drizzle so the Better Auth adapter (and relation
// queries) can resolve models from db._.schema.
export const db = drizzle(sql, { schema })
