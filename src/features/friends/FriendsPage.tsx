import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Icon } from '@/components/Icon'
import { Avatar } from '@/components/Avatar'
import { AsyncState } from '@/components/AsyncState'
import { EmptyState, PageHeader } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { errorMessage } from '@/services/errors'
import { useOpenDirect } from '@/features/messages/queries'
import { useFriendRequests, useFriends, useRespondToRequest } from './queries'

export function FriendsPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [search, setSearch] = useState('')
  const friends = useFriends()
  const requests = useFriendRequests()
  const respond = useRespondToRequest()
  const openDirect = useOpenDirect()

  async function answer(id: string, name: string, accept: boolean) {
    try { await respond.mutateAsync({ id, accept }); toast(accept ? `${name} is now your friend` : 'Request declined') } catch (e) { toast(errorMessage(e)) }
  }
  async function message(friendId: string) {
    try { navigate(`/messages/${await openDirect.mutateAsync(friendId)}`) } catch (e) { toast(errorMessage(e)) }
  }

  return (
    <div>
      <PageHeader title="Friends" subtitle="Your trusted fishing crew" back="/profile" />
      <div className="page-pad max-w-3xl">
        <label className="search-box"><Icon name="search" size={18} /><input aria-label="Search friends" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name" /></label>
        {requests.data && requests.data.length > 0 && (
          <section className="mt-7">
            <div className="section-title"><div><span>NEW</span><h2>Friend requests</h2></div><small>{requests.data.length}</small></div>
            <div className="request-list">
              {requests.data.map(r => (
                <div key={r.id}>
                  <Avatar name={r.sender.displayName} />
                  <span><strong>{r.sender.displayName}</strong><small>{r.sender.homeArea}</small></span>
                  <button aria-label={`Accept ${r.sender.displayName}`} disabled={respond.isPending} onClick={() => answer(r.id, r.sender.displayName, true)} className="accept"><Icon name="check" size={16} /></button>
                  <button aria-label={`Decline ${r.sender.displayName}`} disabled={respond.isPending} onClick={() => answer(r.id, r.sender.displayName, false)} className="reject"><Icon name="close" size={16} /></button>
                </div>
              ))}
            </div>
          </section>
        )}
        <section className="mt-7">
          <AsyncState query={friends} loadingLabel="Loading friends…">
            {list => {
              const shown = list.filter(f => f.displayName.toLowerCase().includes(search.toLowerCase()))
              return (
                <>
                  <div className="section-title"><div><span>YOUR CREW</span><h2>Friends</h2></div><small>{list.length}</small></div>
                  {shown.length ? (
                    <div className="friend-list">
                      {shown.map(f => (
                        <button key={f.userId} onClick={() => message(f.userId)} aria-label={`Message ${f.displayName}`}>
                          <Avatar name={f.displayName} online={f.online} />
                          <span><strong>{f.displayName}</strong><small>{f.online ? 'Online now' : f.homeArea}</small></span>
                          <Icon name="message" size={18} />
                        </button>
                      ))}
                    </div>
                  ) : <EmptyState icon="users" title="No friends found" text={search ? 'Try another name.' : 'Friend requests you accept show up here.'} />}
                </>
              )
            }}
          </AsyncState>
        </section>
      </div>
    </div>
  )
}
