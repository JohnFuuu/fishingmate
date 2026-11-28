import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { listNotifications, markAllNotificationsRead } from '@/services/notifications'

export const useNotifications = () => useQuery({ queryKey: ['notifications'], queryFn: listNotifications })

export function useMarkAllRead() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: markAllNotificationsRead, onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }) })
}
