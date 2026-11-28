import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { addTodo, createActivity, getActivity, joinActivity, leaveActivity, listActivities, listTodos, toggleTodo, type ActivityFilter } from '@/services/activities'
import type { NewActivityInput } from '@/types'

export const useActivities = (filter: ActivityFilter = {}) => useQuery({ queryKey: ['activities', filter], queryFn: () => listActivities(filter) })
export const useActivity = (id: string) => useQuery({ queryKey: ['activity', id], queryFn: () => getActivity(id) })
export const useTodos = (activityId: string, enabled: boolean) =>
  useQuery({ queryKey: ['todos', activityId], queryFn: () => listTodos(activityId), enabled })

/** Membership changes affect lists, detail, checklist access, spot visibility and profile stats. */
function invalidateMembership(qc: QueryClient, id: string) {
  for (const key of [['activities'], ['activity', id], ['todos', id], ['spots'], ['spot'], ['profile']]) qc.invalidateQueries({ queryKey: key })
}

export function useCreateActivity() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (input: NewActivityInput) => createActivity(input), onSuccess: a => invalidateMembership(qc, a.id) })
}

export function useJoinActivity() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: string) => joinActivity(id), onSettled: (_d, _e, id) => invalidateMembership(qc, id) })
}

export function useLeaveActivity() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (id: string) => leaveActivity(id), onSettled: (_d, _e, id) => invalidateMembership(qc, id) })
}

export function useAddTodo(activityId: string) {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (title: string) => addTodo(activityId, title), onSuccess: () => qc.invalidateQueries({ queryKey: ['todos', activityId] }) })
}

export function useToggleTodo(activityId: string) {
  const qc = useQueryClient()
  return useMutation({ mutationFn: (todoId: string) => toggleTodo(todoId), onSuccess: () => qc.invalidateQueries({ queryKey: ['todos', activityId] }) })
}
