import type { MouseEvent } from 'react'
import { AUCKLAND_BOUNDS, projectToCanvas, unprojectFromCanvas } from '@/lib/geo'
import type { LngLat } from '@/types'
import { Icon } from './Icon'

export type MapPin = { id: string; name: string; location: LngLat; isPrivate: boolean }

type Props = {
  pins?: MapPin[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  /** When set, clicking the map places a pin and reports its coordinates. */
  onPlace?: (p: LngLat) => void
  placed?: LngLat | null
  compact?: boolean
}

const clamp = (n: number) => Math.min(96, Math.max(4, n))

/** Illustrated placeholder map; pins are projected from real coordinates. Replaced by MapLibre in P3. */
export function MapCanvas({ pins = [], selectedId, onSelect, onPlace, placed, compact = false }: Props) {
  function handleClick(e: MouseEvent<HTMLDivElement>) {
    if (!onPlace) return
    const r = e.currentTarget.getBoundingClientRect()
    onPlace(unprojectFromCanvas({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }, AUCKLAND_BOUNDS))
  }
  const pos = (p: LngLat) => { const { x, y } = projectToCanvas(p, AUCKLAND_BOUNDS); return { left: `${clamp(x)}%`, top: `${clamp(y)}%` } }
  return (
    <div onClick={handleClick} className={`map-canvas ${onPlace ? 'cursor-crosshair' : ''} ${compact ? 'h-52' : 'h-[390px] lg:h-[calc(100vh-188px)]'}`}>
      <div className="map-water" />
      <span className="map-label top-[19%] left-[16%]">Rangitoto</span>
      <span className="map-label top-[57%] left-[49%]">Waitematā Harbour</span>
      <span className="map-label top-[72%] left-[18%]">Auckland</span>
      <div className="map-road top-[54%] left-[8%] w-[52%] rotate-[-12deg]" />
      {pins.map(p => (
        <button
          key={p.id}
          aria-label={`Open ${p.name}`}
          onClick={e => { e.stopPropagation(); onSelect?.(p.id) }}
          className={`map-pin ${selectedId === p.id ? 'active' : ''}`}
          style={pos(p.location)}
        >
          <Icon name={p.isPrivate ? 'lock' : 'pin'} size={p.isPrivate ? 17 : 20} />
        </button>
      ))}
      {placed && <span className="map-pin active pointer-events-none" style={pos(placed)}><Icon name="pin" size={20} /></span>}
      {!compact && <button className="locate-btn" aria-label="Locate me"><span className="h-3 w-3 rounded-full border-[3px] border-[#147b78]" /></button>}
    </div>
  )
}
