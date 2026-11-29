import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Icon } from '@/components/Icon'
import { Avatar } from '@/components/Avatar'
import { AsyncState } from '@/components/AsyncState'
import { Modal, PageHeader, PrimaryButton } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { NotFoundPage } from '@/app/NotFoundPage'
import { formatDayNumber, formatTime } from '@/lib/dates'
import { errorMessage } from '@/services/errors'
import type { ActivitySummary } from '@/types'
import { useFriends } from '@/features/friends/queries'
import { useOpenDirect } from '@/features/messages/queries'
import { useActivity, useAddTodo, useTodos, useToggleTodo } from './queries'
import { useToggleJoin } from './useToggleJoin'
import { useRequireSignIn } from '@/app/useRequireSignIn'

const VISIBILITY_LABEL = { public: 'PUBLIC ACTIVITY', friends: 'FRIENDS ONLY', invite_only: 'INVITE ONLY' } as const

export function ActivityDetailsPage() {
  const { activityId = '' } = useParams()
  const activity = useActivity(activityId)
  return (
    <AsyncState query={activity} notFound={<NotFoundPage title="Activity not found" text="This activity doesn’t exist or isn’t visible to you." back="/activities" />}>
      {a => <ActivityDetails a={a} />}
    </AsyncState>
  )
}

function ActivityDetails({ a }: { a: ActivitySummary }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [inviting, setInviting] = useState(false)
  const { toggle, busyId } = useToggleJoin()
  const openDirect = useOpenDirect()
  const ensureSignedIn = useRequireSignIn()
  const invite = () => { if (ensureSignedIn()) setInviting(true) }
  const day = formatDayNumber(a.startsAt)
  const full = a.spotsLeft === 0

  async function messageHost() {
    if (!ensureSignedIn()) return
    try { navigate(`/messages/${await openDirect.mutateAsync(a.hostUserId)}`) } catch (e) { toast(errorMessage(e)) }
  }

  return (
    <div>
      <PageHeader title="Activity details" back="/activities" action={<button aria-label="Invite friends" onClick={invite} className="icon-btn"><Icon name="users" /></button>} />
      <div className="detail-wrap">
        <div>
          <div className="activity-hero">
            <span className="date-block"><b>{day.day}</b><small>{day.month}</small></span>
            <div><span className="eyebrow">{VISIBILITY_LABEL[a.visibility]}</span><h2>{a.title}</h2><p>{day.weekday} · {formatTime(a.startsAt)} – {formatTime(a.endsAt)}</p></div>
          </div>
          <section className="content-card mt-4">
            <div className="flex items-center gap-3">
              <div className="spot-icon"><Icon name={a.spotVisible ? 'pin' : 'lock'} /></div>
              <div className="flex-1">
                <small className="eyebrow">FISHING SPOT</small>
                <h3>{a.spot.linkable ? <Link to={`/spots/${a.spot.id}`}>{a.spot.name}</Link> : a.spot.name}</h3>
                <p>{a.spot.area}</p>
              </div>
            </div>
            {!a.spotVisible && <div className="warning"><Icon name="lock" size={17} /><span>Only the general area is shown until you join.</span></div>}
          </section>
          <section className="content-card mt-4"><h3>Trip notes</h3><p>{a.description || 'No notes yet.'}</p></section>
          <div className="action-row">
            {a.viewerIsHost ? (
              <PrimaryButton disabled>You’re hosting</PrimaryButton>
            ) : (
              <PrimaryButton disabled={busyId === a.id || (!a.viewerIsMember && full)} onClick={() => toggle(a)} className={a.viewerIsMember ? 'leave-btn' : ''}>
                {a.viewerIsMember ? 'Leave activity' : full ? 'Full' : 'Join activity'}
              </PrimaryButton>
            )}
            <button onClick={invite} className="secondary-btn"><Icon name="users" size={18} />Invite friends</button>
          </div>
        </div>
        <div>
          <section className="content-card">
            <div className="flex justify-between">
              <div><span className="eyebrow">CREW · {a.memberCount}{a.maxParticipants ? `/${a.maxParticipants}` : ''}</span><h3 className="mt-1">Fishing together</h3></div>
              <div className="flex -space-x-2">{a.members.slice(0, 4).map(m => <Avatar key={m.userId} name={m.displayName} size="sm" />)}</div>
            </div>
            <div className="host-row">
              <Avatar name={a.host.displayName} />
              <div><strong>{a.host.displayName}</strong><p>Host · {a.host.homeArea}</p></div>
              {!a.viewerIsHost && <button onClick={messageHost} disabled={openDirect.isPending} className="small-outline">Message</button>}
            </div>
          </section>
          <Checklist a={a} />
        </div>
      </div>
      {inviting && <InviteModal close={() => setInviting(false)} />}
    </div>
  )
}

function Checklist({ a }: { a: ActivitySummary }) {
  const toast = useToast()
  const todos = useTodos(a.id, a.viewerIsMember)
  const add = useAddTodo(a.id)
  const toggleTodo = useToggleTodo(a.id)
  const [title, setTitle] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    try { await add.mutateAsync(title); setTitle(''); toast('Task added') } catch (err) { toast(errorMessage(err)) }
  }

  return (
    <section className="content-card mt-4">
      <div className="flex items-center justify-between">
        <div><span className="eyebrow">PREP TOGETHER</span><h3 className="mt-1">Checklist</h3></div>
        {todos.data && <span className="text-sm font-semibold text-[#147b78]">{todos.data.filter(t => t.completedAt).length}/{todos.data.length} done</span>}
      </div>
      {!a.viewerIsMember ? (
        <div className="warning"><Icon name="lock" size={17} /><span>Join this activity to see and help with the crew checklist.</span></div>
      ) : (
        <AsyncState query={todos} loadingLabel="Loading checklist…">
          {list => (
            <>
              <div className="task-list">
                {list.map(t => (
                  <label key={t.id} className={t.completedAt ? 'done' : ''}>
                    <input type="checkbox" checked={!!t.completedAt} onChange={() => toggleTodo.mutate(t.id)} />
                    <span className="custom-check"><Icon name="check" size={14} /></span>
                    <span><strong>{t.title}</strong><small>{t.assignedTo?.displayName.split(' ')[0] ?? 'Unassigned'}</small></span>
                  </label>
                ))}
              </div>
              <form onSubmit={submit} className="add-task">
                <input aria-label="New task" value={title} onChange={e => setTitle(e.target.value)} placeholder="Add a task…" />
                <button aria-label="Add task" disabled={add.isPending}><Icon name="plus" size={18} /></button>
              </form>
            </>
          )}
        </AsyncState>
      )}
    </section>
  )
}

function InviteModal({ close }: { close: () => void }) {
  const toast = useToast()
  const friends = useFriends()
  return (
    <Modal title="Invite friends" close={close}>
      <AsyncState query={friends} isEmpty={d => d.length === 0} empty={<p className="text-sm text-[#61767b]">Add friends first to invite them.</p>}>
        {list => (
          <div className="space-y-2">
            {list.map(f => (
              <div className="friend-pick" key={f.userId}>
                <Avatar name={f.displayName} />
                <span><strong>{f.displayName}</strong><small>Fishing buddy</small></span>
                {/* Invites are persisted in P5 (friends & DMs). */}
                <button onClick={() => { toast(`Invite sent to ${f.displayName}`); close() }}>Invite</button>
              </div>
            ))}
          </div>
        )}
      </AsyncState>
    </Modal>
  )
}
