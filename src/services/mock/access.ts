import { ServiceError } from '../errors'
import type { ActivitySummary, Activity, Profile } from '@/types'
import type { MockDb } from './seed'

/** Permission checks mirroring the RLS rules in spec §7.2. Postgres RLS replaces these in P2+. */

export function profileOf(db: MockDb, userId: string): Profile {
  const p = db.profiles.find(x => x.userId === userId)
  if (!p) throw new ServiceError('NOT_FOUND', 'User not found.')
  return p
}

export function areFriends(db: MockDb, a: string, b: string): boolean {
  return db.friendships.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
}

export function joinedMembers(db: MockDb, activityId: string) {
  return db.members.filter(m => m.activityId === activityId && m.status === 'joined')
}

export function isJoined(db: MockDb, activityId: string, userId: string): boolean {
  return joinedMembers(db, activityId).some(m => m.userId === userId)
}

/** Creator, public+published, or a joined member of an activity at this spot. */
export function canViewSpot(db: MockDb, spotId: string, viewerId: string): boolean {
  const s = db.spots.find(x => x.id === spotId)
  if (!s || s.status === 'hidden') return false
  if (s.createdBy === viewerId) return true
  if (s.visibility === 'public' && s.status === 'published') return true
  return db.activities.some(a => a.spotId === spotId && a.status !== 'cancelled' && isJoined(db, a.id, viewerId))
}

export function canViewActivity(db: MockDb, a: Activity, viewerId: string): boolean {
  if (a.hostUserId === viewerId || db.members.some(m => m.activityId === a.id && m.userId === viewerId && m.status !== 'removed')) return true
  if (a.visibility === 'public') return true
  return a.visibility === 'friends' && areFriends(db, a.hostUserId, viewerId)
}

export function requireActivity(db: MockDb, id: string): Activity {
  const a = db.activities.find(x => x.id === id)
  if (!a || !canViewActivity(db, a, db.viewerId)) throw new ServiceError('ACTIVITY_NOT_FOUND', 'This activity does not exist or is not visible to you.')
  return a
}

export function summarizeActivity(db: MockDb, a: Activity): ActivitySummary {
  const viewer = db.viewerId
  const joined = joinedMembers(db, a.id)
  const spot = db.spots.find(s => s.id === a.spotId)!
  const spotVisible = canViewSpot(db, spot.id, viewer)
  return {
    ...a,
    host: profileOf(db, a.hostUserId),
    // Non-members only see the general area of a private spot (spec §4.3).
    spot: spotVisible
      ? { id: spot.id, name: spot.name, area: spot.area, visibility: spot.visibility, linkable: !!spot.real }
      : { id: spot.id, name: 'Private spot', area: spot.area, visibility: 'private', linkable: false },
    spotVisible,
    members: joined.map(m => profileOf(db, m.userId)),
    memberCount: joined.length,
    spotsLeft: a.maxParticipants == null ? null : Math.max(0, a.maxParticipants - joined.length),
    viewerIsMember: joined.some(m => m.userId === viewer),
    viewerIsHost: a.hostUserId === viewer,
  }
}
