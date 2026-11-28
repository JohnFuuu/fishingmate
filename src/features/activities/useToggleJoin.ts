import { useToast } from '@/components/Toast'
import { errorMessage } from '@/services/errors'
import type { ActivitySummary } from '@/types'
import { useRequireSignIn } from '@/app/useRequireSignIn'
import { useJoinActivity, useLeaveActivity } from './queries'

/** Join or leave with success/error toasts (spec §4.2). */
export function useToggleJoin() {
  const toast = useToast()
  const join = useJoinActivity()
  const leave = useLeaveActivity()
  const ensureSignedIn = useRequireSignIn()
  const busyId = (join.isPending && join.variables) || (leave.isPending && leave.variables) || null
  async function toggle(a: ActivitySummary) {
    if (!ensureSignedIn()) return
    try {
      if (a.viewerIsMember) { await leave.mutateAsync(a.id); toast('You left the activity') }
      else { await join.mutateAsync(a.id); toast('You’re going! Activity added to your plans') }
    } catch (e) {
      toast(errorMessage(e))
    }
  }
  return { toggle, busyId }
}
