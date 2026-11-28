import type { ConversationSummary, Message } from '@/types'
import { ServiceError } from './errors'
import { areFriends, profileOf } from './mock/access'
import { newId, nowIso, run } from './mock/db'
import type { ConversationRow, MockDb } from './mock/seed'

export const MAX_MESSAGE_LENGTH = 2000

function requireConversation(db: MockDb, id: string): ConversationRow {
  const c = db.conversations.find(x => x.id === id)
  if (!c || !c.memberIds.includes(db.viewerId)) throw new ServiceError('NOT_FOUND', 'Conversation not found.')
  return c
}

function summarize(db: MockDb, c: ConversationRow): ConversationSummary {
  const otherId = c.memberIds.find(x => x !== db.viewerId)!
  const msgs = db.messages.filter(m => m.conversationId === c.id)
  const lastRead = db.lastReadAt[`${c.id}:${db.viewerId}`] ?? ''
  return {
    id: c.id, kind: c.kind, otherMember: profileOf(db, otherId), online: db.online.includes(otherId),
    lastMessage: msgs.at(-1) ?? null,
    unreadCount: msgs.filter(m => m.senderId !== db.viewerId && m.createdAt > lastRead).length,
  }
}

export function listConversations(): Promise<ConversationSummary[]> {
  return run('conversations.list', db =>
    db.conversations
      .filter(c => c.memberIds.includes(db.viewerId))
      .map(c => summarize(db, c))
      .sort((a, b) => (b.lastMessage?.createdAt ?? '').localeCompare(a.lastMessage?.createdAt ?? '')),
  )
}

export function getConversation(id: string): Promise<ConversationSummary> {
  return run('conversations.get', db => summarize(db, requireConversation(db, id)))
}

/** One direct conversation per friend pair (spec §8.2). Returns its id. */
export function openDirectConversation(friendId: string): Promise<string> {
  return run('conversations.openDirect', db => {
    if (!areFriends(db, db.viewerId, friendId)) throw new ServiceError('NOT_FRIENDS', 'You can only message accepted friends.')
    const directKey = [db.viewerId, friendId].sort().join(':')
    let c = db.conversations.find(x => x.directKey === directKey)
    if (!c) {
      c = { id: newId(), kind: 'direct', memberIds: [db.viewerId, friendId], directKey }
      db.conversations.push(c)
    }
    return c.id
  })
}

export function listMessages(conversationId: string): Promise<Message[]> {
  return run('messages.list', db => {
    requireConversation(db, conversationId)
    return db.messages.filter(m => m.conversationId === conversationId)
  })
}

export function sendMessage(conversationId: string, body: string): Promise<Message> {
  return run('messages.send', db => {
    requireConversation(db, conversationId)
    const clean = body.trim()
    if (!clean) throw new ServiceError('EMPTY_MESSAGE', 'Write a message first.')
    if (clean.length > MAX_MESSAGE_LENGTH) throw new ServiceError('MESSAGE_TOO_LONG', `Messages can be up to ${MAX_MESSAGE_LENGTH} characters.`)
    const m: Message = { id: newId(), conversationId, senderId: db.viewerId, body: clean, createdAt: nowIso() }
    db.messages.push(m)
    db.lastReadAt[`${conversationId}:${db.viewerId}`] = m.createdAt
    return m
  })
}

export function markConversationRead(conversationId: string): Promise<void> {
  return run('conversations.markRead', db => {
    requireConversation(db, conversationId)
    db.lastReadAt[`${conversationId}:${db.viewerId}`] = nowIso()
  })
}
