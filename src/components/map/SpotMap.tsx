import { useEffect, useRef } from 'react'
import { AttributionControl, Map as MapLibre, Marker, NavigationControl, setWorkerUrl, type GeoJSONSource, type MapLayerMouseEvent } from 'maplibre-gl'
// Vite bundles MapLibre's worker (with its shared chunk) and gives us its URL; the default lookup breaks under Vite's dep pre-bundling.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { Point } from 'geojson'
import type { Bounds } from '@/lib/geo'
import { AUCKLAND_CENTER } from '@/lib/geo'
import type { LngLat } from '@/types'
import { DEFAULT_ZOOM, mapStyleUrl, pinsToGeoJSON, REGION_BOUNDS, supportsWebGL, type MapPin } from './mapUtils'

export type SpotMapProps = {
  pins?: MapPin[]
  selectedId?: string | null
  onSelect?: (id: string) => void
  /** Called (debounced) with the visible bounds after the map settles, and once on load. */
  onViewChange?: (bounds: Bounds) => void
  /** When true, tapping the map reports a location via onPlace and the placed pin can be dragged. */
  placing?: boolean
  placed?: LngLat | null
  onPlace?: (p: LngLat) => void
  center?: LngLat
  zoom?: number
  /** Changing this flies the map to the location. */
  focus?: { location: LngLat; zoom?: number } | null
  /** Called when the map can't render (no WebGL, style/tiles unreachable). */
  onError?: () => void
  className?: string
  label?: string
}

setWorkerUrl(workerUrl)

const SOURCE = 'spots'
const TEAL = '#147b78'
const NAVY = '#123746'
const CORAL = '#e66f4f'

/** MapLibre map of spots. Pages depend only on these props; tests replace it with a fake (src/test/FakeSpotMap). */
export function SpotMap({ pins = [], selectedId, onSelect, onViewChange, placing, placed, onPlace, center = AUCKLAND_CENTER, zoom = DEFAULT_ZOOM, focus, onError, className = '', label = 'Map of fishing spots' }: SpotMapProps) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibre | null>(null)
  const loaded = useRef(false)
  const marker = useRef<Marker | null>(null)
  // Latest callbacks/props for listeners registered once.
  const latest = useRef({ onSelect, onViewChange, onPlace, onError, placing, pins })
  latest.current = { onSelect, onViewChange, onPlace, onError, placing, pins }

  useEffect(() => {
    if (!container.current) return
    if (!supportsWebGL()) { latest.current.onError?.(); return }
    let map: MapLibre
    try {
      map = new MapLibre({
        container: container.current,
        style: mapStyleUrl(),
        center: [center.lng, center.lat],
        zoom,
        maxBounds: [[REGION_BOUNDS.west - 1, REGION_BOUNDS.south - 1], [REGION_BOUNDS.east + 1, REGION_BOUNDS.north + 1]],
        attributionControl: false,
      })
    } catch {
      latest.current.onError?.()
      return
    }
    mapRef.current = map
    map.addControl(new AttributionControl({ compact: true }), 'bottom-left')
    map.addControl(new NavigationControl({ showCompass: false }), 'bottom-right')

    let viewTimer: number | undefined
    const reportView = () => {
      window.clearTimeout(viewTimer)
      viewTimer = window.setTimeout(() => {
        const b = map.getBounds()
        latest.current.onViewChange?.({ west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() })
      }, 300)
    }

    const failTimer = window.setTimeout(() => { if (!loaded.current) latest.current.onError?.() }, 15000)
    map.on('error', () => { if (!loaded.current) { window.clearTimeout(failTimer); latest.current.onError?.() } })

    map.on('load', () => {
      loaded.current = true
      window.clearTimeout(failTimer)
      map.addSource(SOURCE, { type: 'geojson', data: pinsToGeoJSON(latest.current.pins ?? []), cluster: true, clusterRadius: 40, clusterMaxZoom: 13 })
      map.addLayer({
        id: 'clusters', type: 'circle', source: SOURCE, filter: ['has', 'point_count'],
        paint: { 'circle-color': TEAL, 'circle-opacity': 0.9, 'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 50, 26], 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' },
      })
      map.addLayer({
        id: 'cluster-count', type: 'symbol', source: SOURCE, filter: ['has', 'point_count'],
        layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 12 },
        paint: { 'text-color': '#fff' },
      })
      // Approximate spots: a soft ~1 km halo instead of a precise pin.
      map.addLayer({
        id: 'spot-approx', type: 'circle', source: SOURCE, filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'approximate'], true]],
        paint: { 'circle-color': TEAL, 'circle-opacity': 0.15, 'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 10, 6, 16, 380], 'circle-stroke-width': 1, 'circle-stroke-color': TEAL },
      })
      map.addLayer({
        id: 'spot-points', type: 'circle', source: SOURCE, filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': ['case', ['get', 'private'], NAVY, TEAL],
          'circle-radius': 9,
          'circle-stroke-width': 3,
          'circle-stroke-color': '#fff',
        },
      })
      map.on('click', 'clusters', async (e: MapLayerMouseEvent) => {
        const f = e.features?.[0]
        if (!f) return
        const zoomTo = await (map.getSource(SOURCE) as GeoJSONSource).getClusterExpansionZoom(f.properties.cluster_id as number)
        map.easeTo({ center: (f.geometry as Point).coordinates as [number, number], zoom: zoomTo })
      })
      map.on('click', 'spot-points', (e: MapLayerMouseEvent) => {
        const id = e.features?.[0]?.properties.id as string | undefined
        if (id && !latest.current.placing) latest.current.onSelect?.(id)
      })
      for (const layer of ['clusters', 'spot-points']) {
        map.on('mouseenter', layer, () => { map.getCanvas().style.cursor = 'pointer' })
        map.on('mouseleave', layer, () => { map.getCanvas().style.cursor = '' })
      }
      reportView()
    })

    map.on('click', e => {
      if (!latest.current.placing) return
      latest.current.onPlace?.({ lng: e.lngLat.lng, lat: e.lngLat.lat })
    })
    map.on('moveend', reportView)

    return () => {
      window.clearTimeout(viewTimer)
      window.clearTimeout(failTimer)
      marker.current?.remove()
      marker.current = null
      loaded.current = false
      mapRef.current = null
      map.remove()
    }
    // The map is created once; later prop changes are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Pins
  useEffect(() => {
    const map = mapRef.current
    if (!map || !loaded.current) return
    ;(map.getSource(SOURCE) as GeoJSONSource | undefined)?.setData(pinsToGeoJSON(pins))
  }, [pins])

  // Selected pin highlight
  useEffect(() => {
    const map = mapRef.current
    if (!map || !loaded.current || !map.getLayer('spot-points')) return
    map.setPaintProperty('spot-points', 'circle-color', ['case', ['==', ['get', 'id'], selectedId ?? ''], CORAL, ['get', 'private'], NAVY, TEAL])
    map.setPaintProperty('spot-points', 'circle-radius', ['case', ['==', ['get', 'id'], selectedId ?? ''], 12, 9])
  }, [selectedId, pins])

  // Placed (draggable) pin
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (!placed) { marker.current?.remove(); marker.current = null; return }
    if (!marker.current) {
      marker.current = new Marker({ color: CORAL, draggable: !!placing }).setLngLat([placed.lng, placed.lat]).addTo(map)
      marker.current.on('dragend', () => {
        const p = marker.current!.getLngLat()
        latest.current.onPlace?.({ lng: p.lng, lat: p.lat })
      })
    } else {
      marker.current.setLngLat([placed.lng, placed.lat]).setDraggable(!!placing)
    }
  }, [placed, placing])

  // Fly to a focus location
  useEffect(() => {
    const map = mapRef.current
    if (!map || !focus) return
    map.flyTo({ center: [focus.location.lng, focus.location.lat], zoom: focus.zoom ?? Math.max(map.getZoom(), 14) })
  }, [focus])

  return <div ref={container} className={`spot-map ${placing ? 'placing' : ''} ${className}`} role="region" aria-label={label} />
}
