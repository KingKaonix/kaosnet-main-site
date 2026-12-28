// Database schema for the Kaosnet rebuild.
// Domains (plan.md §5.3): identity, flywheel, products, billing, jobs.
// Phase 1 defines each domain's tables; this file aggregates them here.

export * from './schema/identity'
export * from './schema/flywheel'
export * from './schema/products'
export * from './schema/billing'
export * from './schema/jobs'
