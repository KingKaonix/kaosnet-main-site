import type { Config } from 'drizzle-kit'

export default {
  schema: './src/lib/db/schema.ts',
  out: './drizzle/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    connectionString: process.env.DATABASE_URL ?? 'postgresql://localhost:5432/kaosnet',
  },
  verbose: true,
  strict: true,
} satisfies Config
