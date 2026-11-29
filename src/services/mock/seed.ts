import { aucklandLocalToUtc, toAucklandDateInput } from '@/lib/dates'
import type { ActivityMember, AppNotification, Activity, FishSpecies, GearRecommendation, LngLat, Message, Profile, Todo } from '@/types'

/** Demo-only spot shape used by the mock activities until P4 (real spots live in Supabase). */
export type DemoSpot = {
  id: string; createdBy: string; regionCode: string; name: string; area: string; description: string; location: LngLat
  locationVisibility: 'exact' | 'approximate'; accessNotes: string | null; safetyNotes: string | null
  visibility: 'private' | 'public'; status: 'draft' | 'published' | 'hidden'; species: string[]; gear: GearRecommendation[]
  createdAt: string; updatedAt: string
  /** Snapshot of a real Supabase spot (P3→P4 bridge). */
  real?: boolean
}

/** Fixed UUIDs so tests and links can reference seed rows. */
const uid = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`

export const SEED = {
  users: { jamie: uid(1), mia: uid(2), noah: uid(3), leo: uid(4), ava: uid(5), sophie: uid(6), james: uid(7), jack: uid(8) },
  spots: { murraysBay: uid(101), musick: uid(102), jamieLedge: uid(103), westhaven: uid(104), noahPrivate: uid(105) },
  activities: { sunrise: uid(201), sunday: uid(202), afterWork: uid(203) },
  conversations: { mia: uid(301), noah: uid(302), ava: uid(303) },
}

export type ConversationRow = { id: string; kind: 'direct'; memberIds: [string, string]; directKey: string }
export type TodoRow = Omit<Todo, 'assignedTo'> & { assignedTo: string | null }
export type FriendRequestRow = { id: string; senderId: string; receiverId: string; status: 'pending' | 'accepted' | 'declined' | 'cancelled'; createdAt: string }

export type MockDb = {
  viewerId: string
  profiles: Profile[]
  species: FishSpecies[]
  spots: DemoSpot[]
  activities: Activity[]
  members: ActivityMember[]
  todos: TodoRow[]
  friendships: [string, string][]
  friendRequests: FriendRequestRow[]
  conversations: ConversationRow[]
  lastReadAt: Record<string, string> // `${conversationId}:${userId}`
  messages: Message[]
  notifications: (AppNotification & { userId: string })[]
  online: string[]
}

const DAY = 86_400_000

/** Next given weekday (0=Sun) in Auckland, at least one day out, at HH:mm local → UTC ISO. */
function upcoming(now: Date, weekday: number, time: string, addHours = 0): string {
  for (let i = 1; i <= 7; i++) {
    const date = toAucklandDateInput(new Date(now.getTime() + i * DAY).toISOString())
    const start = aucklandLocalToUtc(date, time)
    const wd = new Intl.DateTimeFormat('en-US', { timeZone: 'Pacific/Auckland', weekday: 'short' }).format(new Date(start))
    if (['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][weekday] === wd) {
      return new Date(new Date(start).getTime() + addHours * 3600_000).toISOString()
    }
  }
  throw new Error('unreachable')
}

export function createSeed(now = new Date()): MockDb {
  const ago = (mins: number) => new Date(now.getTime() - mins * 60_000).toISOString()
  const created = ago(60 * 24 * 30)
  const { users: U, spots: S, activities: A, conversations: C } = SEED

  const profile = (userId: string, displayName: string, homeArea: string, bio: string | null = null): Profile => ({
    userId, username: displayName.toLowerCase().replace(/\s+/g, '.'), displayName, avatarUrl: null, bio, regionCode: 'NZ-AUK', homeArea,
  })

  const spot = (id: string, createdBy: string, name: string, area: string, lng: number, lat: number, species: string[], extra: Partial<DemoSpot>): DemoSpot => ({
    id, createdBy, regionCode: 'NZ-AUK', name, area, description: '', location: { lng, lat }, locationVisibility: 'exact',
    accessNotes: null, safetyNotes: null, visibility: 'public', status: 'published', species, gear: [], createdAt: created, updatedAt: created, ...extra,
  })

  const activity = (id: string, hostUserId: string, spotId: string, title: string, description: string, startsAt: string, hours: number, max: number): Activity => ({
    id, hostUserId, spotId, title, description, startsAt, endsAt: new Date(new Date(startsAt).getTime() + hours * 3600_000).toISOString(),
    visibility: 'public', status: 'scheduled', maxParticipants: max, createdAt: created, updatedAt: created,
  })

  const join = (activityId: string, userIds: string[]): ActivityMember[] =>
    userIds.map((userId, i) => ({ activityId, userId, role: i === 0 ? 'host' : 'member', status: 'joined', joinedAt: created }))

  const msg = (n: number, conversationId: string, senderId: string, body: string, minsAgo: number): Message => ({
    id: uid(400 + n), conversationId, senderId, body, createdAt: ago(minsAgo),
  })

  return {
    viewerId: U.jamie,
    profiles: [
      profile(U.jamie, 'Jamie Walker', 'North Shore', 'Weekend rock fisher'),
      profile(U.mia, 'Mia Chen', 'North Shore'),
      profile(U.noah, 'Noah Williams', 'East Auckland'),
      profile(U.leo, 'Leo Martin', 'Central Auckland'),
      profile(U.ava, 'Ava Scott', 'West Auckland'),
      profile(U.sophie, 'Sophie Taylor', 'Auckland'),
      profile(U.james, 'James Park', 'Auckland'),
      profile(U.jack, 'Jack Lee', 'North Shore'),
    ],
    species: ['Snapper', 'Kahawai', 'Trevally', 'Kingfish', 'Gurnard', 'John Dory'].map((commonName, i) => ({ id: uid(500 + i), commonName, scientificName: null, active: true })),
    spots: [
      spot(S.murraysBay, U.mia, 'Murrays Bay Wharf', 'North Shore', 174.7569, -36.7297, ['Snapper', 'Kahawai', 'Trevally'], {
        description: 'A relaxed wharf spot with easy access and good shelter in light south-westerlies. Popular around dawn and dusk.',
        accessNotes: 'Public parking is available on Beach Road. Easy walk onto the wharf.',
        safetyNotes: 'Wear a personal flotation device near the outer rail and keep the walkway clear.',
        gear: [{ id: uid(601), category: 'Bait', name: 'Soft bait · Pilchards', description: null }],
      }),
      spot(S.musick, U.noah, 'Musick Point', 'Bucklands Beach', 174.9031, -36.8506, ['Kahawai', 'Trevally'], {
        description: 'Rocky point at the mouth of the Tāmaki Estuary. Best on an incoming tide.',
        accessNotes: 'Short walk from the golf club car park.',
        safetyNotes: 'Rocks are slippery at low tide; watch for wash from passing boats.',
      }),
      spot(S.jamieLedge, U.jamie, 'Secret East Coast Ledge', 'East Auckland', 174.8712, -36.8892, ['Snapper'], {
        visibility: 'private', description: 'My go-to ledge on calm mornings.', locationVisibility: 'approximate',
      }),
      spot(S.westhaven, U.leo, 'Westhaven Marina', 'Waitematā Harbour', 174.7447, -36.8384, ['Kahawai', 'Snapper'], {
        description: 'Breakwater fishing close to the city with plenty of lighting for evening sessions.',
        accessNotes: 'Pay-and-display parking along Westhaven Drive.',
      }),
      spot(S.noahPrivate, U.noah, 'Torbay rocks', 'East Coast Bays', 174.7564, -36.7120, ['Snapper', 'Kingfish'], {
        visibility: 'private', description: "Noah's private rock spot.",
      }),
    ],
    activities: [
      activity(A.sunrise, U.mia, S.murraysBay, 'Sunrise snapper session', "We'll meet by the car park 15 minutes early. Beginners are welcome—bring warm layers and your own rod if you have one.", upcoming(now, 6, '05:30'), 3.5, 5),
      activity(A.sunday, U.noah, S.noahPrivate, 'Easy Sunday fish', 'Relaxed morning, kids welcome. Exact meeting point shared with the crew.', upcoming(now, 0, '07:00'), 3, 4),
      activity(A.afterWork, U.leo, S.westhaven, 'After-work harbour cast', 'Quick session after work. Bring a headlamp.', upcoming(now, 4, '17:45'), 2.25, 6),
    ],
    members: [
      ...join(A.sunrise, [U.mia, U.ava, U.jack]),
      ...join(A.sunday, [U.noah, U.ava]),
      ...join(A.afterWork, [U.leo, U.mia, U.noah, U.ava, U.jack]),
    ],
    todos: [
      { id: uid(701), activityId: A.sunrise, title: 'Bring burley and bait', sortOrder: 1, assignedTo: U.mia, completedAt: ago(60), completedBy: U.mia, createdBy: U.mia },
      { id: uid(702), activityId: A.sunrise, title: 'Check swell forecast', sortOrder: 2, assignedTo: U.jamie, completedAt: null, completedBy: null, createdBy: U.mia },
      { id: uid(703), activityId: A.sunrise, title: 'Pack spare headlamps', sortOrder: 3, assignedTo: U.noah, completedAt: null, completedBy: null, createdBy: U.mia },
    ],
    friendships: [[U.jamie, U.mia], [U.jamie, U.noah], [U.jamie, U.ava], [U.jamie, U.leo]],
    friendRequests: [
      { id: uid(801), senderId: U.sophie, receiverId: U.jamie, status: 'pending', createdAt: ago(120) },
      { id: uid(802), senderId: U.james, receiverId: U.jamie, status: 'pending', createdAt: ago(300) },
    ],
    conversations: [
      { id: C.mia, kind: 'direct', memberIds: [U.jamie, U.mia], directKey: [U.jamie, U.mia].sort().join(':') },
      { id: C.noah, kind: 'direct', memberIds: [U.jamie, U.noah], directKey: [U.jamie, U.noah].sort().join(':') },
      { id: C.ava, kind: 'direct', memberIds: [U.jamie, U.ava], directKey: [U.jamie, U.ava].sort().join(':') },
    ],
    lastReadAt: { [`${C.mia}:${U.jamie}`]: ago(30), [`${C.noah}:${U.jamie}`]: ago(1), [`${C.ava}:${U.jamie}`]: ago(1) },
    messages: [
      msg(1, C.mia, U.jamie, 'Hey, are you going to the sunrise session?', 60),
      msg(2, C.mia, U.mia, 'Morning! Still keen for Saturday?', 20),
      msg(3, C.mia, U.mia, 'Perfect — see you at the car park at 5:15.', 10),
      msg(4, C.noah, U.noah, 'That tide window looks good.', 60 * 24 * 2),
      msg(5, C.ava, U.ava, 'Thanks for the invite!', 60 * 24 * 3),
    ],
    notifications: [
      { id: uid(901), userId: U.jamie, type: 'activity_invite', payload: { text: 'Mia invited you to “Sunrise snapper session”', href: `/activities/${A.sunrise}` }, readAt: null, createdAt: ago(10) },
      { id: uid(902), userId: U.jamie, type: 'friend_request', payload: { text: 'Sophie Taylor sent you a friend request', href: '/friends' }, readAt: null, createdAt: ago(120) },
      { id: uid(903), userId: U.jamie, type: 'activity_todo_changed', payload: { text: 'Mia completed “Bring burley and bait”', href: `/activities/${A.sunrise}` }, readAt: null, createdAt: ago(60 * 24) },
      { id: uid(904), userId: U.jamie, type: 'activity_reminder', payload: { text: 'Your saved activity is coming up this weekend', href: null }, readAt: ago(60), createdAt: ago(60 * 25) },
    ],
    online: [U.mia],
  }
}
