import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { Icon } from '@/components/Icon'
import { AsyncState } from '@/components/AsyncState'
import { PageHeader } from '@/components/ui'
import { useToast } from '@/components/Toast'
import { NotFoundPage } from '@/app/NotFoundPage'
import { formatTime } from '@/lib/dates'
import { errorMessage } from '@/services/errors'
import { useConversation, useMarkRead, useMessages, useSendMessage } from './queries'

export function ConversationPage() {
  const { conversationId = '' } = useParams()
  const toast = useToast()
  const conversation = useConversation(conversationId)
  const messages = useMessages(conversationId)
  const send = useSendMessage(conversationId)
  const markRead = useMarkRead()
  const [text, setText] = useState('')

  const { mutate: mark } = markRead
  useEffect(() => { if (conversation.isSuccess) mark(conversationId) }, [conversation.isSuccess, conversationId, mark])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    // Draft is only cleared after a successful send, so it survives network failures (spec §4.2).
    try { await send.mutateAsync(text); setText('') } catch (err) { toast(errorMessage(err)) }
  }

  return (
    <AsyncState query={conversation} notFound={<NotFoundPage title="Conversation not found" text="This conversation doesn’t exist or you’re not a member." back="/messages" />}>
      {c => (
        <div className="chat-page">
          <PageHeader title={c.otherMember.displayName} subtitle={c.online ? 'Online now' : c.otherMember.homeArea ?? undefined} back="/messages" />
          <div className="chat-body">
            <AsyncState query={messages} loadingLabel="Loading messages…">
              {list => (
                <>
                  {list.map(m => {
                    const mine = m.senderId !== c.otherMember.userId
                    return <div key={m.id} className={`bubble ${mine ? 'mine' : ''}`}>{m.body}<small>{formatTime(m.createdAt)}</small></div>
                  })}
                </>
              )}
            </AsyncState>
          </div>
          <form onSubmit={submit} className="composer">
            <input aria-label="Message" value={text} onChange={e => setText(e.target.value)} placeholder="Write a message…" maxLength={2000} />
            <button aria-label="Send" className="send-btn" disabled={send.isPending || !text.trim()}><Icon name="send" size={18} /></button>
          </form>
        </div>
      )}
    </AsyncState>
  )
}
