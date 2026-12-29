// Plugin context construction (plan §7 Phase 2): binds the structural seams
// in src/lib/plugins/types.ts to real implementations.
//
//   - PluginAuth     → the authenticated member (Better Auth session user +
//                      org membership role); hasRole() answers against the
//                      canonical role hierarchy in src/lib/tenancy/roles.ts.
//   - PluginDatabase → the org-scoped data handle: orgId plus the plugin's
//                      table namespace. Product code queries the typed
//                      Drizzle tables directly with this orgId (the namespace
//                      names the physical table prefix, e.g. chatbot_*).
//
// Phase 3 products construct their context from an ActorContext (API layer)
// or a verified job payload; nothing here touches the network or env.

import { isRole, roleAtLeast } from '@/lib/tenancy/roles'
import type { Role } from '@/lib/tenancy/roles'
import type { PluginAuth, PluginContext, PluginDatabase } from '@/lib/plugins/types'

export type PluginAuthInput = {
  userId: string
  orgId: string
  role: Role
}

export function createPluginAuth(input: PluginAuthInput): PluginAuth {
  return {
    userId: input.userId,
    orgId: input.orgId,
    hasRole(role: string): boolean {
      if (!isRole(role)) return false
      // "hasRole" means "holds at least this role in the hierarchy": an owner
      // passes every role check, a member passes only 'member'.
      return roleAtLeast(input.role, role)
    },
  }
}

export function createPluginDatabase(orgId: string, namespace: string): PluginDatabase {
  return { orgId, namespace }
}

export function createPluginContext(input: {
  orgId: string
  userId: string
  role: Role
  namespace: string
}): PluginContext {
  return {
    orgId: input.orgId,
    userId: input.userId,
    db: createPluginDatabase(input.orgId, input.namespace),
    auth: createPluginAuth({
      userId: input.userId,
      orgId: input.orgId,
      role: input.role,
    }),
  }
}
