import { describe, expect, it } from 'vitest'

import { can, defaultRoles, roleAtLeast, roleHierarchy } from '@/lib/tenancy/roles'

describe('defaultRoles', () => {
  it('gives the owner every permission', () => {
    expect(defaultRoles().owner).toEqual(['*'])
  })

  it('gives admins org, member, product, and job management', () => {
    const admin = defaultRoles().admin
    expect(admin).toContain('update:org')
    expect(admin).toContain('add:member')
    expect(admin).toContain('remove:member')
  })

  it('gives members read access and job creation only', () => {
    const member = defaultRoles().member
    expect(member).toContain('read:org')
    expect(member).toContain('create:job')
    expect(member).not.toContain('update:org')
    expect(member).not.toContain('add:member')
  })
})

describe('roleHierarchy', () => {
  it('lists roles from the most authority to the least', () => {
    expect(roleHierarchy()).toEqual(['owner', 'admin', 'member'])
  })

  it('treats the owner as at least every other role', () => {
    expect(roleAtLeast('owner', 'admin')).toBe(true)
    expect(roleAtLeast('owner', 'member')).toBe(true)
  })

  it('does not treat a member as an admin or owner', () => {
    expect(roleAtLeast('member', 'admin')).toBe(false)
    expect(roleAtLeast('member', 'owner')).toBe(false)
    expect(roleAtLeast('admin', 'owner')).toBe(false)
  })
})

describe('can', () => {
  it('lets the owner do everything', () => {
    expect(can('owner', 'delete', 'org')).toBe(true)
    expect(can('owner', 'transfer-ownership', 'org')).toBe(true)
    expect(can('owner', 'update', 'member')).toBe(true)
    expect(can('owner', 'read', 'billing')).toBe(true)
  })

  it('stops a member from deleting anything', () => {
    expect(can('member', 'delete', 'org')).toBe(false)
    expect(can('member', 'delete', 'member')).toBe(false)
    expect(can('member', 'remove', 'member')).toBe(false)
    expect(can('member', 'transfer-ownership', 'org')).toBe(false)
  })

  it('lets an admin manage but not transfer ownership', () => {
    expect(can('admin', 'update', 'org')).toBe(true)
    expect(can('admin', 'add', 'member')).toBe(true)
    expect(can('admin', 'remove', 'member')).toBe(true)
    expect(can('admin', 'transfer-ownership', 'org')).toBe(false)
    expect(can('admin', 'delete', 'org')).toBe(false)
  })
})
