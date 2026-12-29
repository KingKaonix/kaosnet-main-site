import { describe, expect, it } from 'vitest'

import { createPluginAuth, createPluginContext, createPluginDatabase } from '@/lib/plugins/context'

describe('createPluginAuth', () => {
  const member = { userId: 'u1', orgId: 'o1', role: 'member' as const }

  it('reports the bound identity', () => {
    const auth = createPluginAuth(member)
    expect(auth.userId).toBe('u1')
    expect(auth.orgId).toBe('o1')
  })

  it('answers hasRole through the hierarchy: a member holds member only', () => {
    const auth = createPluginAuth(member)
    expect(auth.hasRole('member')).toBe(true)
    expect(auth.hasRole('admin')).toBe(false)
    expect(auth.hasRole('owner')).toBe(false)
  })

  it('lets an owner pass every role check', () => {
    const auth = createPluginAuth({ userId: 'u2', orgId: 'o1', role: 'owner' })
    expect(auth.hasRole('member')).toBe(true)
    expect(auth.hasRole('admin')).toBe(true)
    expect(auth.hasRole('owner')).toBe(true)
  })

  it('rejects unknown role names', () => {
    const auth = createPluginAuth(member)
    expect(auth.hasRole('superuser')).toBe(false)
    expect(auth.hasRole('')).toBe(false)
  })
})

describe('createPluginDatabase', () => {
  it('carries the org scope and table namespace', () => {
    const database = createPluginDatabase('o1', 'chatbot')
    expect(database.orgId).toBe('o1')
    expect(database.namespace).toBe('chatbot')
  })
})

describe('createPluginContext', () => {
  it('binds auth and db seams to one org', () => {
    const context = createPluginContext({
      orgId: 'o1',
      userId: 'u1',
      role: 'admin',
      namespace: 'chatbot',
    })
    expect(context.orgId).toBe('o1')
    expect(context.userId).toBe('u1')
    expect(context.db.orgId).toBe('o1')
    expect(context.db.namespace).toBe('chatbot')
    expect(context.auth.orgId).toBe('o1')
    expect(context.auth.hasRole('member')).toBe(true)
    expect(context.auth.hasRole('owner')).toBe(false)
  })
})
