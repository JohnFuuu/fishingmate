import type { Bounds } from '@/lib/geo'
import type { FishSpecies, NewSpotInput, Spot, SpotInput, SpotPin } from '@/types'
import { ServiceError } from './errors'
import { toServiceError } from './profiles'
import { supabase } from './supabase'

type PinRow = {
  id: string; name: string; area: string; species: string[]; lng: number; lat: number
  location_is_approximate: boolean; visibility: Spot['visibility']; is_mine: boolean
}

type SpotJson = {
  id: string; name: string; area: string; description: string; access_notes: string | null; safety_notes: string | null
  visibility: Spot['visibility']; location_visibility: Spot['locationVisibility']; status: Spot['status']
  lng: number; lat: number; location_is_approximate: boolean; species: string[]; gear: string[]; is_mine: boolean
  created_at: string; updated_at: string
}

export const toSpotPin = (r: PinRow): SpotPin => ({
  id: r.id, name: r.name, area: r.area, species: r.species, location: { lng: r.lng, lat: r.lat },
  locationIsApproximate: r.location_is_approximate, visibility: r.visibility, isMine: r.is_mine,
})

export const toSpot = (j: SpotJson): Spot => ({
  id: j.id, name: j.name, area: j.area, description: j.description, accessNotes: j.access_notes, safetyNotes: j.safety_notes,
  visibility: j.visibility, locationVisibility: j.location_visibility, status: j.status, location: { lng: j.lng, lat: j.lat },
  locationIsApproximate: j.location_is_approximate, species: j.species, gear: j.gear, isMine: j.is_mine,
  createdAt: j.created_at, updatedAt: j.updated_at,
})

/** RPC payload for create_spot/update_spot; only keys that are set are sent (update treats missing keys as unchanged). */
export function toSpotPayload(input: SpotInput): Record<string, unknown> {
  const p: Record<string, unknown> = {}
  if (input.name !== undefined) p.name = input.name.trim()
  if (input.area !== undefined) p.area = input.area
  if (input.description !== undefined) p.description = input.description
  if (input.location) { p.lng = input.location.lng; p.lat = input.location.lat }
  if (input.species !== undefined) p.species = input.species
  if (input.gear !== undefined) p.gear = input.gear
  if (input.visibility !== undefined) p.visibility = input.visibility
  if (input.locationVisibility !== undefined) p.location_visibility = input.locationVisibility
  if (input.accessNotes !== undefined) p.access_notes = input.accessNotes
  if (input.safetyNotes !== undefined) p.safety_notes = input.safetyNotes
  return p
}

export function toSpotError(e: unknown): ServiceError {
  const code = (e as { code?: string })?.code
  if (code === 'P0002') return new ServiceError('SPOT_NOT_FOUND', 'This spot doesn’t exist or isn’t shared with you.')
  if (code === '22023') return new ServiceError('INVALID_LOCATION', (e as { message?: string }).message?.startsWith('Unknown species') ? (e as { message: string }).message : 'Choose a valid location on the map.')
  return toServiceError(e)
}

export type SpotView = { bounds: Bounds; species?: string; query?: string }

/** Spots visible to the caller inside the map viewport (max 200, nearest the centre first). */
export async function listSpotsInView(view: SpotView): Promise<SpotPin[]> {
  const { west, south, east, north } = view.bounds
  const { data, error } = await supabase.rpc('spots_in_view', {
    west, south, east, north, species: view.species ?? null, q: view.query?.trim() || null,
  })
  if (error) throw toSpotError(error)
  return (data as PinRow[]).map(toSpotPin)
}

export async function getSpot(id: string): Promise<Spot> {
  const { data, error } = await supabase.rpc('get_spot', { spot_id: id })
  if (error) throw toSpotError(error)
  return toSpot(data as SpotJson)
}

export async function createSpot(input: NewSpotInput): Promise<string> {
  const { data, error } = await supabase.rpc('create_spot', { payload: toSpotPayload(input) })
  if (error) throw toSpotError(error)
  return data as string
}

export async function updateSpot(id: string, input: SpotInput): Promise<void> {
  const { error } = await supabase.rpc('update_spot', { spot_id: id, payload: toSpotPayload(input) })
  if (error) throw toSpotError(error)
}

export async function listSpecies(): Promise<FishSpecies[]> {
  const { data, error } = await supabase.from('fish_species').select('id, common_name, scientific_name, active').eq('active', true).order('common_name')
  if (error) throw toSpotError(error)
  return (data ?? []).map(r => ({ id: r.id, commonName: r.common_name, scientificName: r.scientific_name, active: r.active }))
}

export async function getMySpotCount(): Promise<number> {
  const { data, error } = await supabase.rpc('my_spot_count')
  if (error) throw toSpotError(error)
  return data as number
}
