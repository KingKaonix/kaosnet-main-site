export type Role = 'owner' | 'admin' | 'member'

const hierarchy: readonly Role[] = ['owner', 'admin', 'member']

/** Narrow an arbitrary string (e.g. a DB column value) to the Role union. */
export function isRole(value: string): value is Role {
  return hierarchy.includes(value as Role)
}

export function roleHierarchy(): readonly Role[] {
  return hierarchy
}

export function roleAtLeast(role: Role, required: Role): boolean {
  return hierarchy.indexOf(role) <= hierarchy.indexOf(required)
}

export function defaultRoles(): Record<Role, string[]> {
  return {
    owner: ['*'],
    admin: [
      'read:org',
      'update:org',
      'read:member',
      'add:member',
      'remove:member',
      'read:product',
      'update:product',
      'read:job',
      'create:job',
    ],
    member: ['read:org', 'read:product', 'read:job', 'create:job'],
  }
}

function permissionMatches(permission: string, action: string, resource: string): boolean {
  if (permission === '*') {
    return true
  }
  const separator = permission.indexOf(':')
  if (separator === -1) {
    return false
  }
  const permAction = permission.slice(0, separator)
  const permResource = permission.slice(separator + 1)
  if (permAction !== '*' && permAction !== action) {
    return false
  }
  if (permResource !== '*' && permResource !== resource) {
    return false
  }
  return true
}

export function can(user: Role, action: string, resource: string): boolean {
  const permissions = defaultRoles()[user]
  return permissions.some((permission) => permissionMatches(permission, action, resource))
}
