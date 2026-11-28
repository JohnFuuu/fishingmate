import type { Profile } from '@/types'
import { profileOf } from './mock/access'
import { run } from './mock/db'

export type ProfileStats = { spots: number; activities: number; friends: number }

export function getCurrentProfile(): Promise<Profile> {
  return run('profiles.me', db => profileOf(db, db.viewerId))
}

export function getProfileStats(): Promise<ProfileStats> {
  return run('profiles.stats', db => ({
    spots: db.spots.filter(s => s.createdBy === db.viewerId).length,
    activities: db.members.filter(m => m.userId === db.viewerId && m.status === 'joined').length,
    friends: db.friendships.filter(f => f.includes(db.viewerId)).length,
  }))
}
