/**
 * Domain types. Field names follow spec §6.1 in camelCase; the service layer maps to/from DB columns.
 * Ids are UUID strings; timestamps are UTC ISO strings.
 */
export type Id = string
export type IsoDateTime = string
export type LngLat = { lng: number; lat: number }

export type Profile = {
  userId: Id
  username: string
  displayName: string
  avatarUrl: string | null
  bio: string | null
  regionCode: string
  homeArea: string | null
}

export type SpotVisibility = 'private' | 'public'
export type SpotStatus = 'draft' | 'published' | 'hidden'
export type LocationVisibility = 'exact' | 'approximate'

export type FishSpecies = { id: Id; commonName: string; scientificName: string | null; active: boolean }

export type GearRecommendation = { id: Id; category: string; name: string; description: string | null }

/** A spot as returned to the current viewer. `location` is already blurred server-side when approximate. */
export type Spot = {
  id: Id
  name: string
  area: string
  description: string
  accessNotes: string | null
  safetyNotes: string | null
  visibility: SpotVisibility
  locationVisibility: LocationVisibility
  status: SpotStatus
  location: LngLat
  locationIsApproximate: boolean
  species: string[]
  gear: string[]
  isMine: boolean
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

/** Lightweight spot for maps and lists (spots_in_view). */
export type SpotPin = Pick<Spot, 'id' | 'name' | 'area' | 'species' | 'location' | 'locationIsApproximate' | 'visibility' | 'isMine'>

/** Fields a user can set on a spot. All optional so the same shape serves updates. */
export type SpotInput = Partial<{
  name: string
  area: string
  description: string
  location: LngLat
  locationVisibility: LocationVisibility
  accessNotes: string
  safetyNotes: string
  visibility: SpotVisibility
  species: string[]
  gear: string[]
}>

export type NewSpotInput = SpotInput & { name: string; area: string; location: LngLat }

export type ActivityVisibility = 'public' | 'friends' | 'invite_only'
export type ActivityStatus = 'scheduled' | 'cancelled' | 'completed'
export type MemberRole = 'host' | 'member'
export type MemberStatus = 'invited' | 'joined' | 'left' | 'removed'

export type Activity = {
  id: Id
  hostUserId: Id
  spotId: Id
  title: string
  description: string
  startsAt: IsoDateTime
  endsAt: IsoDateTime
  visibility: ActivityVisibility
  status: ActivityStatus
  maxParticipants: number | null
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

export type ActivityMember = { activityId: Id; userId: Id; role: MemberRole; status: MemberStatus; joinedAt: IsoDateTime | null }

/** Activity joined with what a list/detail page needs, from the current viewer's perspective. */
export type ActivitySummary = Activity & {
  host: Profile
  spot: Pick<Spot, 'id' | 'name' | 'area' | 'visibility'> & { /** True when it's a real (Supabase) spot page to link to. */ linkable: boolean }
  /** False when the viewer may only see the general area (private spot, not yet joined). */
  spotVisible: boolean
  members: Profile[]
  memberCount: number
  spotsLeft: number | null
  viewerIsMember: boolean
  viewerIsHost: boolean
}

export type NewActivityInput = {
  spotId: Id
  title: string
  description?: string
  startsAt: IsoDateTime
  endsAt: IsoDateTime
  visibility: ActivityVisibility
  maxParticipants: number | null
  /** P3→P4 bridge: snapshot of the real spot, stored by the demo activities service. Removed in P4. */
  spot?: Pick<Spot, 'id' | 'name' | 'area' | 'visibility'>
}

export type Todo = {
  id: Id
  activityId: Id
  title: string
  sortOrder: number
  assignedTo: Profile | null
  completedAt: IsoDateTime | null
  completedBy: Id | null
  createdBy: Id
}

export type FriendRequestStatus = 'pending' | 'accepted' | 'declined' | 'cancelled'
export type FriendRequest = { id: Id; sender: Profile; receiverId: Id; status: FriendRequestStatus; createdAt: IsoDateTime }

export type Friend = Profile & { online: boolean; conversationId: Id | null }

export type Message = { id: Id; conversationId: Id; senderId: Id; body: string; createdAt: IsoDateTime }

export type ConversationSummary = {
  id: Id
  kind: 'direct' | 'activity'
  otherMember: Profile
  online: boolean
  lastMessage: Message | null
  unreadCount: number
}

export type NotificationType =
  | 'friend_request'
  | 'friend_request_result'
  | 'activity_invite'
  | 'activity_member_joined'
  | 'activity_member_left'
  | 'activity_cancelled'
  | 'activity_todo_changed'
  | 'activity_reminder'

export type AppNotification = {
  id: Id
  type: NotificationType
  /** Pre-rendered text plus link target. Never contains DM bodies or private coordinates (spec §6.1). */
  payload: { text: string; href: string | null }
  readAt: IsoDateTime | null
  createdAt: IsoDateTime
}
