import type { Friend, FriendRequest } from '@/types'
import { ServiceError } from './errors'
import { profileOf } from './mock/access'
import { run } from './mock/db'

export function listFriends(): Promise<Friend[]> {
  return run('friends.list', db =>
    db.friendships
      .filter(([a, b]) => a === db.viewerId || b === db.viewerId)
      .map(([a, b]) => (a === db.viewerId ? b : a))
      .map(id => ({
        ...profileOf(db, id),
        online: db.online.includes(id),
        conversationId: db.conversations.find(c => c.memberIds.includes(id) && c.memberIds.includes(db.viewerId))?.id ?? null,
      })),
  )
}

export function listFriendRequests(): Promise<FriendRequest[]> {
  return run('friendRequests.list', db =>
    db.friendRequests
      .filter(r => r.receiverId === db.viewerId && r.status === 'pending')
      .map(r => ({ id: r.id, sender: profileOf(db, r.senderId), receiverId: r.receiverId, status: r.status, createdAt: r.createdAt })),
  )
}

/** Only the receiver may accept or decline (spec §7.2). */
export function respondToFriendRequest(id: string, accept: boolean): Promise<void> {
  return run('friendRequests.respond', db => {
    const r = db.friendRequests.find(x => x.id === id && x.status === 'pending')
    if (!r || r.receiverId !== db.viewerId) throw new ServiceError('NOT_FOUND', 'Friend request not found.')
    r.status = accept ? 'accepted' : 'declined'
    if (accept) db.friendships.push([r.senderId, r.receiverId])
  })
}
