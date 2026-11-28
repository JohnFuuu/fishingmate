import { beforeAll, describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { anonClient, createTestUser, uniqueName } from './helpers'

let a: { client: SupabaseClient; userId: string }
let b: { client: SupabaseClient; userId: string }
let aName: string

beforeAll(async () => {
  a = await createTestUser('a')
  b = await createTestUser('b')
  aName = uniqueName('alice')
  const { error } = await a.client.from('profiles').insert({ user_id: a.userId, username: aName, display_name: 'Alice' })
  expect(error).toBeNull()
})

describe('profiles RLS', () => {
  it('lets anonymous visitors read public profiles', async () => {
    const { data, error } = await anonClient().from('profiles').select('username, display_name, region_code').eq('user_id', a.userId)
    expect(error).toBeNull()
    expect(data).toEqual([{ username: aName, display_name: 'Alice', region_code: 'NZ-AUK' }])
  })

  it("rejects inserting a profile for someone else's user_id", async () => {
    const { error } = await a.client.from('profiles').insert({ user_id: b.userId, username: uniqueName('fake'), display_name: 'Fake' })
    expect(error?.code).toBe('42501')
  })

  it("does not let B update A's profile", async () => {
    const { data } = await b.client.from('profiles').update({ display_name: 'Hacked' }).eq('user_id', a.userId).select()
    expect(data).toEqual([])
    const { data: after } = await anonClient().from('profiles').select('display_name').eq('user_id', a.userId).single()
    expect(after?.display_name).toBe('Alice')
  })

  it('lets A update their own profile and bumps updated_at', async () => {
    const before = await a.client.from('profiles').select('updated_at').eq('user_id', a.userId).single()
    const { data, error } = await a.client.from('profiles').update({ bio: 'Rock fisher' }).eq('user_id', a.userId).select('bio, updated_at').single()
    expect(error).toBeNull()
    expect(data?.bio).toBe('Rock fisher')
    expect(new Date(data!.updated_at).getTime()).toBeGreaterThanOrEqual(new Date(before.data!.updated_at).getTime())
  })

  it('does not let users delete profiles', async () => {
    await a.client.from('profiles').delete().eq('user_id', a.userId)
    const { data } = await anonClient().from('profiles').select('user_id').eq('user_id', a.userId)
    expect(data).toHaveLength(1)
  })

  it('rejects a duplicate username', async () => {
    const { error } = await b.client.from('profiles').insert({ user_id: b.userId, username: aName, display_name: 'Bob' })
    expect(error?.code).toBe('23505')
  })

  it('rejects uppercase usernames so case variants cannot coexist', async () => {
    const { error } = await b.client.from('profiles').insert({ user_id: b.userId, username: aName.toUpperCase(), display_name: 'Bob' })
    expect(error?.code).toBe('23514')
  })

  it('enforces username format', async () => {
    for (const username of ['ab', 'Bad Name!', 'x'.repeat(21)]) {
      const { error } = await b.client.from('profiles').insert({ user_id: b.userId, username, display_name: 'Bob' })
      expect(error?.code, username).toBe('23514')
    }
  })

  it('enforces display name and bio length', async () => {
    const r1 = await b.client.from('profiles').insert({ user_id: b.userId, username: uniqueName('bob'), display_name: '' })
    expect(r1.error?.code).toBe('23514')
    const r2 = await a.client.from('profiles').update({ bio: 'x'.repeat(281) }).eq('user_id', a.userId)
    expect(r2.error?.code).toBe('23514')
  })

  it('reports username availability case-insensitively', async () => {
    const taken = await anonClient().rpc('is_username_available', { name: aName.toUpperCase() })
    expect(taken.data).toBe(false)
    const free = await anonClient().rpc('is_username_available', { name: uniqueName('nobody') })
    expect(free.data).toBe(true)
  })

  it('does not let anonymous visitors create or edit profiles', async () => {
    const ins = await anonClient().from('profiles').insert({ user_id: a.userId, username: uniqueName('anon'), display_name: 'Anon' })
    expect(ins.error?.code).toBe('42501')
    const { data } = await anonClient().from('profiles').update({ display_name: 'Anon' }).eq('user_id', a.userId).select()
    expect(data ?? []).toEqual([])
  })

  it('does not let users set or change bookkeeping columns', async () => {
    const ins = await b.client.from('profiles').insert({ user_id: b.userId, username: uniqueName('bob'), display_name: 'Bob', created_at: '2000-01-01T00:00:00Z' })
    expect(ins.error?.code).toBe('42501')
    const upd = await a.client.from('profiles').update({ user_id: b.userId }).eq('user_id', a.userId)
    expect(upd.error?.code).toBe('42501')
  })

  it('exposes the Auckland region', async () => {
    const { data } = await anonClient().from('regions').select('code, name, country_code')
    expect(data).toContainEqual({ code: 'NZ-AUK', name: 'Auckland', country_code: 'NZ' })
  })
})
