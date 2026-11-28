import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { listFriendRequests, listFriends, respondToFriendRequest } from '@/services/friends'

export const useFriends = () => useQuery({ queryKey: ['friends'], queryFn: listFriends })
export const useFriendRequests = () => useQuery({ queryKey: ['friendRequests'], queryFn: listFriendRequests })

export function useRespondToRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, accept }: { id: string; accept: boolean }) => respondToFriendRequest(id, accept),
    onSuccess: () => { for (const k of ['friends', 'friendRequests', 'profile']) qc.invalidateQueries({ queryKey: [k] }) },
  })
}
