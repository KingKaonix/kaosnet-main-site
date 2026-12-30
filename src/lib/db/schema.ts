// Database schema for the Kaosnet rebuild.
// Domains (plan §7): auth (Better Auth models), identity (tenancy orgs),
// flywheel, products, billing, jobs. This file aggregates them; the Drizzle
// client and the Better Auth adapter both consume it.

export * from './schema/auth'
export * from './schema/identity'
export * from './schema/flywheel'
export * from './schema/products'
export * from './schema/billing'
export * from './schema/jobs'
export * from './schema/chatbot'
export * from './schema/scheduling'
export * from './schema/templates'
