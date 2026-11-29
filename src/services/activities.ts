import type { ActivitySummary, NewActivityInput, Todo } from '@/types'
import { ServiceError } from './errors'
import { canViewSpot, isJoined, joinedMembers, profileOf, requireActivity, summarizeActivity } from './mock/access'
import { newId, nowIso, run } from './mock/db'
import type { MockDb, TodoRow } from './mock/seed'

export type ActivityFilter = { area?: string }

/** Public, scheduled, not yet finished (spec §8.2 "浏览公共活动"). */
export function listActivities(filter: ActivityFilter = {}): Promise<ActivitySummary[]> {
  return run('activities.list', db => {
    const now = Date.now()
    return db.activities
      .filter(a => a.visibility === 'public' && a.status === 'scheduled' && new Date(a.endsAt).getTime() > now)
      .map(a => summarizeActivity(db, a))
      .filter(a => !filter.area || a.spot.area === filter.area)
      .sort((x, y) => x.startsAt.localeCompare(y.startsAt))
  })
}

export function getActivity(id: string): Promise<ActivitySummary> {
  return run('activities.get', db => summarizeActivity(db, requireActivity(db, id)))
}

export function createActivity(input: NewActivityInput): Promise<ActivitySummary> {
  return run('activities.create', db => {
    // P3→P4 bridge: real spots live in Supabase; keep a snapshot so demo activities can reference them.
    if (input.spot && input.spot.id === input.spotId && !db.spots.some(s => s.id === input.spotId)) {
      const now = nowIso()
      db.spots.push({
        id: input.spot.id, createdBy: db.viewerId, regionCode: 'NZ-AUK', name: input.spot.name, area: input.spot.area, description: '',
        location: { lng: 0, lat: 0 }, locationVisibility: 'exact', accessNotes: null, safetyNotes: null, visibility: input.spot.visibility,
        status: 'published', species: [], gear: [], createdAt: now, updatedAt: now, real: true,
      })
    }
    if (!canViewSpot(db, input.spotId, db.viewerId)) throw new ServiceError('SPOT_NOT_FOUND', 'Choose a spot you have access to.')
    const title = input.title.trim()
    if (!title) throw new ServiceError('VALIDATION_ERROR', 'Give your activity a name.', { fields: ['title'] })
    if (!(new Date(input.endsAt).getTime() > new Date(input.startsAt).getTime())) throw new ServiceError('INVALID_TIME_RANGE', 'The end time must be after the start time.')
    if (input.maxParticipants != null && input.maxParticipants < 1) throw new ServiceError('VALIDATION_ERROR', 'Maximum people must be at least 1.', { fields: ['maxParticipants'] })
    const now = nowIso()
    const activity = {
      id: newId(), hostUserId: db.viewerId, spotId: input.spotId, title, description: input.description?.trim() ?? '',
      startsAt: input.startsAt, endsAt: input.endsAt, visibility: input.visibility, status: 'scheduled' as const,
      maxParticipants: input.maxParticipants, createdAt: now, updatedAt: now,
    }
    db.activities.push(activity)
    db.members.push({ activityId: activity.id, userId: db.viewerId, role: 'host', status: 'joined', joinedAt: now })
    return summarizeActivity(db, activity)
  })
}

/** Mirrors the transactional join RPC planned for P4: status, membership and capacity checked together. */
export function joinActivity(id: string): Promise<ActivitySummary> {
  return run('activities.join', db => {
    const a = requireActivity(db, id)
    if (a.status !== 'scheduled') throw new ServiceError('ACTIVITY_NOT_OPEN', 'This activity is no longer open.')
    if (isJoined(db, id, db.viewerId)) throw new ServiceError('ALREADY_MEMBER', "You've already joined this activity.")
    if (a.maxParticipants != null && joinedMembers(db, id).length >= a.maxParticipants) {
      throw new ServiceError('ACTIVITY_FULL', 'This activity is full.', { maxParticipants: a.maxParticipants })
    }
    const existing = db.members.find(m => m.activityId === id && m.userId === db.viewerId)
    if (existing?.status === 'removed') throw new ServiceError('FORBIDDEN', 'You were removed from this activity.')
    if (existing) Object.assign(existing, { status: 'joined', joinedAt: nowIso() })
    else db.members.push({ activityId: id, userId: db.viewerId, role: 'member', status: 'joined', joinedAt: nowIso() })
    return summarizeActivity(db, a)
  })
}

export function leaveActivity(id: string): Promise<ActivitySummary> {
  return run('activities.leave', db => {
    const a = requireActivity(db, id)
    if (a.hostUserId === db.viewerId) throw new ServiceError('HOST_CANNOT_LEAVE', 'Hosts cancel the activity instead of leaving.')
    const m = db.members.find(x => x.activityId === id && x.userId === db.viewerId && x.status === 'joined')
    if (!m) throw new ServiceError('NOT_MEMBER', "You haven't joined this activity.")
    m.status = 'left'
    return summarizeActivity(db, a)
  })
}

function requireMember(db: MockDb, activityId: string) {
  requireActivity(db, activityId)
  if (!isJoined(db, activityId, db.viewerId)) throw new ServiceError('FORBIDDEN', 'Join this activity to see and edit its checklist.')
}

const toTodo = (db: MockDb, t: TodoRow): Todo => ({ ...t, assignedTo: t.assignedTo ? profileOf(db, t.assignedTo) : null })

export function listTodos(activityId: string): Promise<Todo[]> {
  return run('todos.list', db => {
    requireMember(db, activityId)
    return db.todos.filter(t => t.activityId === activityId).sort((a, b) => a.sortOrder - b.sortOrder).map(t => toTodo(db, t))
  })
}

export function addTodo(activityId: string, title: string): Promise<Todo> {
  return run('todos.add', db => {
    requireMember(db, activityId)
    const clean = title.trim()
    if (!clean) throw new ServiceError('VALIDATION_ERROR', 'Task title is required.')
    const order = Math.max(0, ...db.todos.filter(t => t.activityId === activityId).map(t => t.sortOrder)) + 1
    const row: TodoRow = { id: newId(), activityId, title: clean, sortOrder: order, assignedTo: db.viewerId, completedAt: null, completedBy: null, createdBy: db.viewerId }
    db.todos.push(row)
    return toTodo(db, row)
  })
}

export function toggleTodo(todoId: string): Promise<Todo> {
  return run('todos.toggle', db => {
    const t = db.todos.find(x => x.id === todoId)
    if (!t) throw new ServiceError('NOT_FOUND', 'Task not found.')
    requireMember(db, t.activityId)
    if (t.completedAt) Object.assign(t, { completedAt: null, completedBy: null })
    else Object.assign(t, { completedAt: nowIso(), completedBy: db.viewerId })
    return toTodo(db, t)
  })
}
