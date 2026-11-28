import { useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '@/components/Icon'
import { Avatar } from '@/components/Avatar'
import { AsyncState } from '@/components/AsyncState'
import { EmptyState, PageHeader } from '@/components/ui'
import { formatShortWhen } from '@/lib/dates'
import { useConversations } from './queries'

export function MessagesPage() {
  const [search, setSearch] = useState('')
  const conversations = useConversations()
  return (
    <div>
      <PageHeader title="Messages" subtitle="Your fishing friends" action={<Link to="/friends" aria-label="Friends" className="icon-btn"><Icon name="users" /></Link>} />
      <div className="page-pad max-w-3xl">
        <label className="search-box"><Icon name="search" size={18} /><input aria-label="Search conversations" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search conversations" /></label>
        <AsyncState query={conversations} loadingLabel="Loading conversations…">
          {list => {
            const shown = list.filter(c => c.otherMember.displayName.toLowerCase().includes(search.toLowerCase()))
            return shown.length ? (
              <div className="conversation-list">
                {shown.map(c => (
                  <Link to={`/messages/${c.id}`} key={c.id}>
                    <Avatar name={c.otherMember.displayName} online={c.online} />
                    <span><strong>{c.otherMember.displayName}</strong><small>{c.lastMessage?.body ?? 'Say hello'}</small></span>
                    <span className="conversation-meta">{c.lastMessage && <time dateTime={c.lastMessage.createdAt}>{formatShortWhen(c.lastMessage.createdAt)}</time>}{c.unreadCount > 0 && <i>{c.unreadCount}</i>}</span>
                  </Link>
                ))}
              </div>
            ) : <EmptyState icon="message" title={search ? 'No matches' : 'No conversations yet'} text={search ? 'Try another name.' : 'Message a friend to start chatting.'} />
          }}
        </AsyncState>
        <Link to="/friends" className="secondary-btn mt-6 w-full"><Icon name="users" size={18} />Find friends</Link>
      </div>
    </div>
  )
}
