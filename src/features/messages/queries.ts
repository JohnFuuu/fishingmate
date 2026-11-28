import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getConversation, listConversations, listMessages, markConversationRead, openDirectConversation, sendMessage } from '@/services/messages'

export const useConversations = () => useQuery({ queryKey: ['conversations'], queryFn: listConversations })
export const useConversation = (id: string) => useQuery({ queryKey: ['conversation', id], queryFn: () => getConversation(id) })
export const useMessages = (id: string) => useQuery({ queryKey: ['messages', id], queryFn: () => listMessages(id) })

export function useSendMessage(conversationId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: string) => sendMessage(conversationId, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['messages', conversationId] }); qc.invalidateQueries({ queryKey: ['conversations'] }) },
  })
}

export function useMarkRead() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: string) => markConversationRead(id), onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }) })
}

export function useOpenDirect() {
  return useMutation({ mutationFn: (friendId: string) => openDirectConversation(friendId) })
}
