import { beforeAll, describe, expect, it } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { adminClient, anonClient, createTestUser } from './helpers'

type User = { client: SupabaseClient; userId: string }
let a: User
let b: User
const AUCKLAND = { west: 174.4, south: -37.2, east: 175.3, north: -36.5 }
const ids: Record<string, string> = {}
// A tag unique to this run, so filters don't pick up rows from earlier runs.
const tag = `t${Math.random().toString(36).slice(2, 8)}`

const exact = { lng: 174.7569, lat: -36.7297 }
const approx = { lng: 174.9031, lat: -36.8506 }
const priv = { lng: 174.8712, lat: -36.8892 }

function spot(name: string, p: { lng: number; lat: number }, extra: Record<string, unknown> = {}) {
  return { name: `${name} ${tag}`, area: 'North Shore', description: 'desc', lng: p.lng, lat: p.lat, species: ['Snapper'], gear: ['Soft bait'], ...extra }
}

const view = (c: SupabaseClient, extra: Record<string, unknown> = {}) =>
  c.rpc('spots_in_view', { ...AUCKLAND, q: tag, ...extra })

const kmBetween = (p: { lng: number; lat: number }, q: { lng: number; lat: number }) => {
  const r = (x: number) => (x * Math.PI) / 180
  const h = Math.sin(r(q.lat - p.lat) / 2) ** 2 + Math.cos(r(p.lat)) * Math.cos(r(q.lat)) * Math.sin(r(q.lng - p.lng) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

beforeAll(async () => {
  a = await createTestUser('spot-a')
  b = await createTestUser('spot-b')
  for (const [key, payload] of [
    ['exact', spot('Public exact', exact, { visibility: 'public', species: ['Snapper', 'Kahawai'] })],
    ['approx', spot('Public approx', approx, { visibility: 'public', location_visibility: 'approximate', species: ['Trevally'] })],
    ['priv', spot('Private', priv)],
  ] as const) {
    const { data, error } = await a.client.rpc('create_spot', { payload })
    expect(error).toBeNull()
    ids[key] = data as string
  }
})

describe('spots_in_view', () => {
  it('shows public spots to anonymous visitors, with exact coords only for exact spots', async () => {
    const { data, error } = await view(anonClient())
    expect(error).toBeNull()
    const byId = Object.fromEntries((data as any[]).map(r => [r.id, r]))
    expect(Object.keys(byId).sort()).toEqual([ids.exact, ids.approx].sort())
    expect([byId[ids.exact].lng, byId[ids.exact].lat]).toEqual([exact.lng, exact.lat])
    const blurred = byId[ids.approx]
    expect(blurred.location_is_approximate).toBe(true)
    expect([blurred.lng, blurred.lat]).not.toEqual([approx.lng, approx.lat])
    expect(kmBetween(blurred, approx)).toBeLessThan(1.5)
  })

  it('never shows a private spot to someone else', async () => {
    for (const c of [anonClient(), b.client]) {
      const { data } = await view(c)
      expect((data as any[]).map(r => r.id)).not.toContain(ids.priv)
    }
  })

  it("shows the creator their own spots with exact coordinates", async () => {
    const { data } = await view(a.client)
    const byId = Object.fromEntries((data as any[]).map(r => [r.id, r]))
    expect(byId[ids.priv].is_mine).toBe(true)
    expect([byId[ids.approx].lng, byId[ids.approx].lat]).toEqual([approx.lng, approx.lat])
    expect(byId[ids.approx].location_is_approximate).toBe(false)
  })

  it('filters by species', async () => {
    const { data } = await view(anonClient(), { species: 'Kahawai' })
    expect((data as any[]).map(r => r.id)).toEqual([ids.exact])
  })

  it('returns nothing for a far-away box', async () => {
    const { data } = await anonClient().rpc('spots_in_view', { west: 10, south: 40, east: 11, north: 41, q: tag })
    expect(data).toEqual([])
  })

  it('caps results at 200 and tolerates out-of-range boxes', async () => {
    const { data, error } = await anonClient().rpc('spots_in_view', { west: -500, south: -100, east: 500, north: 100, max_rows: 10000 })
    expect(error).toBeNull()
    expect((data as any[]).length).toBeLessThanOrEqual(200)
  })
})

describe('approximate locations cannot be recovered', () => {
  it('filters by the blurred point, so a tiny box around the exact point finds nothing', async () => {
    const d = 0.00005
    const tiny = { west: approx.lng - d, south: approx.lat - d, east: approx.lng + d, north: approx.lat + d }
    const { data } = await anonClient().rpc('spots_in_view', { ...tiny, q: tag })
    expect((data as any[]).map(r => r.id)).not.toContain(ids.approx)
  })

  it('finds the spot with a tiny box around the blurred point', async () => {
    const { data: all } = await view(anonClient())
    const blurred = (all as any[]).find(r => r.id === ids.approx)
    const d = 0.00005
    const { data } = await anonClient().rpc('spots_in_view', { west: blurred.lng - d, south: blurred.lat - d, east: blurred.lng + d, north: blurred.lat + d, q: tag })
    expect((data as any[]).map(r => r.id)).toContain(ids.approx)
  })

  it('still lets the creator find their own spot by its exact point', async () => {
    const d = 0.00005
    const { data } = await a.client.rpc('spots_in_view', { west: approx.lng - d, south: approx.lat - d, east: approx.lng + d, north: approx.lat + d, q: tag })
    expect((data as any[]).map(r => r.id)).toContain(ids.approx)
  })
})

describe('spots whose owner deleted their account', () => {
  it('stay blurred and are nobody’s', async () => {
    const c = await createTestUser('spot-c')
    const { data: id } = await c.client.rpc('create_spot', { payload: spot('Orphan', approx, { visibility: 'public', location_visibility: 'approximate' }) })
    expect((await adminClient().auth.admin.deleteUser(c.userId)).error).toBeNull()
    for (const client of [anonClient(), b.client]) {
      const { data: one } = await client.rpc('get_spot', { spot_id: id })
      expect(one).toMatchObject({ is_mine: false, location_is_approximate: true })
      expect([one.lng, one.lat]).not.toEqual([approx.lng, approx.lat])
      const { data: list } = await view(client)
      const row = (list as any[]).find(r => r.id === id)
      expect(row).toMatchObject({ is_mine: false, location_is_approximate: true })
    }
  })
})

describe('get_spot', () => {
  it('returns details including species and gear', async () => {
    const { data, error } = await anonClient().rpc('get_spot', { spot_id: ids.exact })
    expect(error).toBeNull()
    expect(data).toMatchObject({ id: ids.exact, species: ['Kahawai', 'Snapper'], gear: ['Soft bait'], is_mine: false, lng: exact.lng, lat: exact.lat })
  })

  it('blurs approximate spots for others', async () => {
    const { data } = await b.client.rpc('get_spot', { spot_id: ids.approx })
    expect([data.lng, data.lat]).not.toEqual([approx.lng, approx.lat])
    expect(data.location_is_approximate).toBe(true)
  })

  it('hides private spots from others with P0002', async () => {
    for (const c of [anonClient(), b.client]) {
      const { error } = await c.rpc('get_spot', { spot_id: ids.priv })
      expect(error?.code).toBe('P0002')
    }
  })

  it('shows the owner their private spot', async () => {
    const { data } = await a.client.rpc('get_spot', { spot_id: ids.priv })
    expect(data).toMatchObject({ is_mine: true, visibility: 'private', lng: priv.lng, lat: priv.lat })
  })
})

describe('direct table access', () => {
  it("does not let others select A's rows", async () => {
    const r1 = await b.client.from('spots').select('id').in('id', Object.values(ids))
    expect(r1.data ?? []).toEqual([])
    const r2 = await anonClient().from('spots').select('id').in('id', Object.values(ids))
    expect(r2.data ?? []).toEqual([])
  })
})

describe('writes', () => {
  it('defaults new spots to private', async () => {
    const { data: id } = await b.client.rpc('create_spot', { payload: spot('Defaulted', exact) })
    const { data } = await b.client.rpc('get_spot', { spot_id: id })
    expect(data.visibility).toBe('private')
    expect(data.location_visibility).toBe('exact')
  })

  it('rejects invalid coordinates with 22023', async () => {
    const { error } = await a.client.rpc('create_spot', { payload: spot('Bad', { lng: 174, lat: 95 }) })
    expect(error?.code).toBe('22023')
  })

  it('rejects anonymous creation', async () => {
    const { error } = await anonClient().rpc('create_spot', { payload: spot('Anon', exact) })
    expect(error).not.toBeNull()
  })

  it("does not let B update A's spot", async () => {
    const { error } = await b.client.rpc('update_spot', { spot_id: ids.exact, payload: { name: 'Hacked' } })
    expect(error?.code).toBe('P0002')
    const { data } = await anonClient().rpc('get_spot', { spot_id: ids.exact })
    expect(data.name).toBe(`Public exact ${tag}`)
  })

  it("does not let B update A's spot directly", async () => {
    const { data } = await b.client.from('spots').update({ name: 'Hacked' }).eq('id', ids.exact).select()
    expect(data ?? []).toEqual([])
  })

  it('does not let owners change moderation status', async () => {
    const upd = await a.client.from('spots').update({ status: 'hidden' }).eq('id', ids.exact)
    expect(upd.error?.code).toBe('42501')
    const ins = await a.client.from('spots').insert({ created_by: a.userId, name: 'x', area: 'y', location: 'SRID=4326;POINT(174.7 -36.8)', status: 'published' })
    expect(ins.error?.code).toBe('42501')
  })

  it("does not let B read A's species or gear rows directly", async () => {
    const r1 = await b.client.from('spot_species').select('spot_id').eq('spot_id', ids.exact)
    const r2 = await b.client.from('spot_gear_recommendations').select('id').eq('spot_id', ids.exact)
    expect([r1.data ?? [], r2.data ?? []]).toEqual([[], []])
  })

  it('lets A update their spot, species and gear', async () => {
    const { error } = await a.client.rpc('update_spot', { spot_id: ids.priv, payload: { name: `Renamed ${tag}`, visibility: 'public', species: ['Gurnard'], gear: [] } })
    expect(error).toBeNull()
    const { data } = await anonClient().rpc('get_spot', { spot_id: ids.priv })
    expect(data).toMatchObject({ name: `Renamed ${tag}`, species: ['Gurnard'], gear: [], visibility: 'public' })
  })

  it('counts my spots', async () => {
    const { data } = await a.client.rpc('my_spot_count')
    expect(data).toBe(3)
  })

  it('lists active fish species', async () => {
    const { data } = await anonClient().from('fish_species').select('common_name').eq('active', true)
    expect((data ?? []).map(r => r.common_name)).toEqual(expect.arrayContaining(['Snapper', 'Kahawai', 'Tarakihi']))
  })
})
