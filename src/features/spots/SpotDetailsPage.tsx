import { Link, useParams } from 'react-router'
import { Icon } from '@/components/Icon'
import { AsyncState } from '@/components/AsyncState'
import { SpotMap } from '@/components/map/SpotMap'
import { FishTag, PageHeader } from '@/components/ui'
import { NotFoundPage } from '@/app/NotFoundPage'
import { useSpot } from './queries'

export function SpotDetailsPage() {
  const { spotId = '' } = useParams()
  const spot = useSpot(spotId)
  return (
    <AsyncState query={spot} notFound={<NotFoundPage title="Spot not found" text="This spot doesn’t exist or isn’t shared with you." />}>
      {s => (
        <div>
          <PageHeader title="Spot details" back="/" action={s.isMine ? <Link to={`/spots/${s.id}/edit`} className="small-outline">Edit</Link> : undefined} />
          <div className="detail-wrap">
            <div>
              <div className="overflow-hidden rounded-2xl">
                <SpotMap key={s.id} className="h-56" center={s.location} zoom={s.locationIsApproximate ? 13 : 15} label={`Map of ${s.name}`}
                  pins={[{ id: s.id, name: s.name, location: s.location, isPrivate: s.visibility === 'private', isApproximate: s.locationIsApproximate, isMine: s.isMine }]} selectedId={s.locationIsApproximate ? null : s.id} />
              </div>
              <div className="mt-5 flex items-start justify-between gap-3">
                <div><h2 className="detail-title">{s.name}</h2><p className="subtle mt-1"><Icon name="pin" size={15} /> {s.area}, Auckland</p></div>
                <span className="public-pill">{s.visibility === 'public' ? 'Public' : 'Private'}</span>
              </div>
              {s.locationIsApproximate && <p className="field-help mt-2">Approximate location (~1 km) — the creator shares only the general area.</p>}
              {s.species.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{s.species.map(f => <FishTag key={f}>{f}</FishTag>)}</div>}
              <section className="content-card mt-5">
                <h3>About this spot</h3>
                <p>{s.description || 'No description yet.'}</p>
                <div className="info-grid">
                  <div><small>GOOD FOR</small><strong>{s.gear.join(' · ') || '—'}</strong></div>
                  <div><small>LOCATION</small><strong>{s.locationIsApproximate ? 'Approximate area' : 'Exact pin'}</strong></div>
                </div>
              </section>
              <section className="content-card mt-4">
                <h3>Access & safety</h3>
                <p>{[s.accessNotes, s.safetyNotes].filter(Boolean).join(' ') || 'No access notes yet.'}</p>
                <div className="warning"><Icon name="alert" size={18} /><span>Check local conditions before leaving. Never fish alone in rough weather.</span></div>
              </section>
            </div>
            <div>
              {/* Demo tide card — replaced by the NIWA TideProvider in P6. */}
              <section className="tide-card">
                <div className="flex items-start justify-between"><div><span className="eyebrow">TODAY · DEMO FORECAST</span><h3>Tide outlook</h3></div><Icon name="wave" className="text-[#18827d]" size={28} /></div>
                <div className="tide-chart">
                  <svg viewBox="0 0 340 90" aria-hidden="true"><path d="M0 65 C55 65,55 18,112 18 S170 75,226 75 S285 25,340 25" fill="none" stroke="#16817c" strokeWidth="3" /><path d="M0 65 C55 65,55 18,112 18 S170 75,226 75 S285 25,340 25 L340 90 L0 90Z" fill="url(#tideFill)" /><defs><linearGradient id="tideFill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#4db4ac" stopOpacity=".25" /><stop offset="1" stopColor="#4db4ac" stopOpacity=".02" /></linearGradient></defs></svg>
                  <span className="now-line">NOW</span>
                </div>
                <div className="tide-times"><div><small>HIGH</small><strong>6:42 AM</strong><span>2.8 m</span></div><div><small>LOW</small><strong>12:56 PM</strong><span>0.6 m</span></div><div><small>HIGH</small><strong>7:12 PM</strong><span>2.9 m</span></div></div>
                <div className="data-source"><span>Local time · Chart datum</span><span>Demo data</span><span>Source: Demo coastal model</span></div>
              </section>
              <p className="disclaimer">Predictions are for planning only and are not for navigation or safety decisions.</p>
              <Link to={`/activities/new?spotId=${s.id}`} className="primary-btn mt-5 w-full">Plan an activity here</Link>
            </div>
          </div>
        </div>
      )}
    </AsyncState>
  )
}
