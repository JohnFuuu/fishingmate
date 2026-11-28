import { useState } from 'react'
import { Link } from 'react-router'
import { Icon } from '@/components/Icon'
import { AsyncState } from '@/components/AsyncState'
import { EmptyState, PageHeader } from '@/components/ui'
import { aucklandWeekday } from '@/lib/dates'
import type { ActivitySummary } from '@/types'
import { ActivityCard } from './ActivityCard'
import { useActivities } from './queries'
import { useToggleJoin } from './useToggleJoin'

const AREAS = ['North Shore', 'East Auckland', 'East Coast Bays', 'Bucklands Beach', 'Waitematā Harbour']
type When = 'any' | 'weekend' | 'week'
const WEEK = 7 * 86_400_000

function matchesWhen(a: ActivitySummary, when: When): boolean {
  if (when === 'any') return true
  const start = new Date(a.startsAt).getTime()
  if (start - Date.now() > WEEK) return false
  return when === 'week' || [0, 6].includes(aucklandWeekday(a.startsAt))
}

export function ActivitiesPage() {
  const [area, setArea] = useState('')
  const [when, setWhen] = useState<When>('any')
  const activities = useActivities(area ? { area } : {})
  const { toggle, busyId } = useToggleJoin()
  return (
    <div>
      <PageHeader title="Activities" subtitle="Find people to fish with" action={<Link to="/activities/new" className="primary-btn header-create"><Icon name="plus" size={18} /> Create</Link>} />
      <div className="page-pad">
        <div className="filter-bar">
          <label><Icon name="calendar" size={17} /><select aria-label="When" value={when} onChange={e => setWhen(e.target.value as When)}><option value="any">Any time</option><option value="weekend">This weekend</option><option value="week">Next 7 days</option></select></label>
          <label><Icon name="pin" size={17} /><select aria-label="Area" value={area} onChange={e => setArea(e.target.value)}><option value="">All areas</option>{AREAS.map(a => <option key={a}>{a}</option>)}</select></label>
        </div>
        <AsyncState query={activities} loadingLabel="Loading activities…">
          {data => {
            const shown = data.filter(a => matchesWhen(a, when))
            return (
              <>
                <div className="section-title"><div><span>UPCOMING</span><h2>Open activities</h2></div><small>{shown.length} available</small></div>
                {shown.length ? (
                  <div className="activity-grid">{shown.map(a => <ActivityCard key={a.id} activity={a} busy={busyId === a.id} onToggleJoin={() => toggle(a)} />)}</div>
                ) : <EmptyState icon="calendar" title="No activities match" text="Try another area or time, or start your own." />}
              </>
            )
          }}
        </AsyncState>
        <div className="mt-8 rounded-2xl bg-[#e7f1ef] p-5">
          <h3 className="font-bold text-[#143a49]">Can’t find the right trip?</h3>
          <p className="mt-1 text-sm text-[#61767b]">Pick one of your saved spots and invite your crew.</p>
          <Link to="/activities/new" className="text-link mt-3">Create an activity <Icon name="chevron" size={16} /></Link>
        </div>
      </div>
    </div>
  )
}
