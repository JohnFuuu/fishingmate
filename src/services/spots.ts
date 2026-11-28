import { isValidLngLat } from '@/lib/geo'
import type { FishSpecies, NewSpotInput, Spot } from '@/types'
import { ServiceError } from './errors'
import { canViewSpot } from './mock/access'
import { newId, nowIso, run } from './mock/db'

export type SpotFilter = { query?: string; species?: string }

export function listSpots(filter: SpotFilter = {}): Promise<Spot[]> {
  return run('spots.list', db => {
    const q = filter.query?.trim().toLowerCase() ?? ''
    return db.spots.filter(s =>
      canViewSpot(db, s.id, db.viewerId) &&
      (s.createdBy === db.viewerId || s.visibility === 'public') &&
      (!filter.species || s.species.includes(filter.species)) &&
      (!q || `${s.name} ${s.area}`.toLowerCase().includes(q)),
    )
  })
}

export function getSpot(id: string): Promise<Spot> {
  return run('spots.get', db => {
    const s = db.spots.find(x => x.id === id)
    if (!s || !canViewSpot(db, id, db.viewerId)) throw new ServiceError('SPOT_NOT_FOUND', 'This spot does not exist or is not visible to you.')
    return s
  })
}

export function createSpot(input: NewSpotInput): Promise<Spot> {
  return run('spots.create', db => {
    const name = input.name.trim()
    if (!name || !input.area.trim()) throw new ServiceError('VALIDATION_ERROR', 'Add a name and area for this spot.', { fields: ['name', 'area'] })
    if (!isValidLngLat(input.location)) throw new ServiceError('INVALID_LOCATION', 'Choose a valid location on the map.')
    const now = nowIso()
    const spot: Spot = {
      id: newId(), createdBy: db.viewerId, regionCode: 'NZ-AUK', name, area: input.area.trim(),
      description: input.description?.trim() ?? '', location: input.location, locationVisibility: input.locationVisibility ?? 'exact',
      accessNotes: input.accessNotes?.trim() || null, safetyNotes: input.safetyNotes?.trim() || null,
      visibility: input.visibility ?? 'private', status: 'published', species: input.species ?? [], gear: [], createdAt: now, updatedAt: now,
    }
    db.spots.push(spot)
    return spot
  })
}

export function listSpecies(): Promise<FishSpecies[]> {
  return run('species.list', db => db.species.filter(s => s.active))
}
