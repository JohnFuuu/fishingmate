import { beforeEach, describe, expect, it } from 'vitest'
import { resetMockDb, setMockLatency, setMockFailure, actAs } from './mock/db'
import { SEED } from './mock/seed'
import { createSpot, getSpot, listSpots } from './spots'
import { createActivity, getActivity, joinActivity, leaveActivity, listActivities, listTodos, addTodo, toggleTodo } from './activities'
import { listMessages, sendMessage, listConversations, markConversationRead, openDirectConversation } from './messages'
import { listFriendRequests, respondToFriendRequest, listFriends } from './friends'
import { ServiceError } from './errors'

const code = async (p: Promise<unknown>) => {
  try { await p } catch (e) { return (e as ServiceError).code }
  return 'NO_ERROR'
}
const hour = 3600_000
const future = (h: number) => new Date(Date.now() + h * hour).toISOString()

beforeEach(() => { resetMockDb(); setMockLatency(0); setMockFailure(null) })

describe('spots', () => {
  it('defaults new spots to private and keeps notes/species', async () => {
    const s = await createSpot({ name: 'My ledge', area: 'North Shore', location: { lng: 174.75, lat: -36.8 }, description: 'Low tide only', species: ['Snapper', 'Kahawai'] })
    expect(s.visibility).toBe('private')
    expect(s.description).toBe('Low tide only')
    expect(s.species).toEqual(['Snapper', 'Kahawai'])
    expect((await getSpot(s.id)).name).toBe('My ledge')
  })
  it('rejects invalid coordinates and blank names', async () => {
    expect(await code(createSpot({ name: 'x', area: 'a', location: { lng: 200, lat: 0 } }))).toBe('INVALID_LOCATION')
    expect(await code(createSpot({ name: '  ', area: 'a', location: { lng: 174, lat: -36 } }))).toBe('VALIDATION_ERROR')
  })
  it("hides other users' private spots", async () => {
    const ids = (await listSpots()).map(s => s.id)
    expect(ids).not.toContain(SEED.spots.noahPrivate)
    expect(await code(getSpot(SEED.spots.noahPrivate))).toBe('SPOT_NOT_FOUND')
  })
  it('filters by query and species', async () => {
    expect((await listSpots({ query: 'musick' })).map(s => s.name)).toEqual(['Musick Point'])
    expect((await listSpots({ species: 'Trevally' })).every(s => s.species.includes('Trevally'))).toBe(true)
  })
})

describe('activities', () => {
  it('requires an existing, viewable spot', async () => {
    const input = { title: 'Trip', startsAt: future(24), endsAt: future(26), visibility: 'public' as const, maxParticipants: 4 }
    expect(await code(createActivity({ ...input, spotId: 'nope' }))).toBe('SPOT_NOT_FOUND')
    expect(await code(createActivity({ ...input, spotId: SEED.spots.noahPrivate }))).toBe('SPOT_NOT_FOUND')
  })
  it('requires endsAt after startsAt', async () => {
    expect(await code(createActivity({ spotId: SEED.spots.murraysBay, title: 'T', startsAt: future(5), endsAt: future(5), visibility: 'public', maxParticipants: 4 }))).toBe('INVALID_TIME_RANGE')
  })
  it('makes the creator the joined host', async () => {
    const a = await createActivity({ spotId: SEED.spots.murraysBay, title: 'T', description: 'Bring bait', startsAt: future(5), endsAt: future(8), visibility: 'public', maxParticipants: 4 })
    const s = await getActivity(a.id)
    expect(s.viewerIsHost && s.viewerIsMember).toBe(true)
    expect(s.memberCount).toBe(1)
    expect(s.description).toBe('Bring bait')
  })
  it('rejects joining a full activity with ACTIVITY_FULL', async () => {
    await joinActivity(SEED.activities.afterWork) // 5/6 -> 6/6
    expect((await getActivity(SEED.activities.afterWork)).spotsLeft).toBe(0)
    actAs(SEED.users.sophie)
    expect(await code(joinActivity(SEED.activities.afterWork))).toBe('ACTIVITY_FULL')
  })
  it('keeps member count consistent across join/leave/join', async () => {
    const id = SEED.activities.sunrise
    const before = (await getActivity(id)).memberCount
    await joinActivity(id)
    expect(await code(joinActivity(id))).toBe('ALREADY_MEMBER')
    await leaveActivity(id)
    await joinActivity(id)
    expect((await getActivity(id)).memberCount).toBe(before + 1)
  })
  it('masks a private spot until the viewer joins', async () => {
    const before = await getActivity(SEED.activities.sunday)
    expect(before.spot.name).toBe('Private spot')
    await joinActivity(SEED.activities.sunday)
    expect((await getActivity(SEED.activities.sunday)).spot.name).toBe('Torbay rocks')
  })
  it('lists only upcoming public scheduled activities', async () => {
    const list = await listActivities()
    expect(list.length).toBe(3)
    expect(list.every(a => a.visibility === 'public' && a.status === 'scheduled')).toBe(true)
  })
  it('restricts todos to members', async () => {
    expect(await code(listTodos(SEED.activities.afterWork))).toBe('FORBIDDEN')
    await joinActivity(SEED.activities.afterWork)
    const t = await addTodo(SEED.activities.afterWork, 'Bring ice')
    expect((await toggleTodo(t.id)).completedAt).not.toBeNull()
    expect((await listTodos(SEED.activities.afterWork)).map(x => x.title)).toContain('Bring ice')
  })
})

describe('messages and friends', () => {
  it('rejects blank and too-long messages', async () => {
    const c = SEED.conversations.mia
    expect(await code(sendMessage(c, '   '))).toBe('EMPTY_MESSAGE')
    expect(await code(sendMessage(c, 'x'.repeat(2001)))).toBe('MESSAGE_TOO_LONG')
    await sendMessage(c, ' hi ')
    expect((await listMessages(c)).at(-1)?.body).toBe('hi')
  })
  it('tracks unread counts', async () => {
    const mia = () => listConversations().then(cs => cs.find(c => c.id === SEED.conversations.mia)!)
    expect((await mia()).unreadCount).toBe(2)
    await markConversationRead(SEED.conversations.mia)
    expect((await mia()).unreadCount).toBe(0)
  })
  it('accepting a request creates a friend who can be messaged', async () => {
    const [req] = await listFriendRequests()
    expect(await code(openDirectConversation(req.sender.userId))).toBe('NOT_FRIENDS')
    await respondToFriendRequest(req.id, true)
    expect((await listFriends()).map(f => f.userId)).toContain(req.sender.userId)
    expect(typeof (await openDirectConversation(req.sender.userId))).toBe('string')
  })
})

describe('failure injection', () => {
  it('surfaces injected failures as ServiceError', async () => {
    setMockFailure(op => op === 'spots.list')
    expect(await code(listSpots())).toBe('NETWORK_ERROR')
  })
})
