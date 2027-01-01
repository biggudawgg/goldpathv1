import { useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import { Crosshair } from 'lucide-react'
import { MAP_STYLE } from './MapView'
import type { Hospital } from './api'

type Place = { lat: number; lon: number }
type Match = { hospital: Hospital; rank: number }
type Pin = Match & { x: number; y: number }
type Props = {
  matches: Match[]
  origin: Place | null
  fromMap: boolean
  onSelect: (hospital: Hospital) => void
}

const coordinates = ({ lat, lon }: Place): [number, number] => [lon, lat]

/** A read-only overview of the fastest matches. Fitting this map must never change
 * the routing origin or move the crew's main map, even when GPS is unavailable. */
export function HospitalPreview({ matches, origin, fromMap, onSelect }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<maplibregl.Map | null>(null)
  const [positions, setPositions] = useState<{ pins: Pin[]; start: { x: number; y: number } | null }>()
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    if (!container.current) return
    let preview: maplibregl.Map
    try {
      preview = new maplibregl.Map({
        container: container.current, style: MAP_STYLE, interactive: false,
        attributionControl: false, fadeDuration: 0, trackResize: false,
      })
    } catch {
      // A browser with no spare WebGL context can still show the full list.
      setUnavailable(true)
      return
    }
    preview.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right')
    preview.getCanvas().setAttribute('aria-hidden', 'true')
    preview.on('error', () => {
      if (!preview.getStyle()) setUnavailable(true)
    })
    preview.on('load', () => setUnavailable(false))
    map.current = preview
    return () => {
      map.current = null
      preview.remove()
    }
  }, [])

  useEffect(() => {
    const preview = map.current
    const box = container.current
    if (!preview || !box || !matches.length) return
    const fastest = matches.slice(0, 3)
    const bounds = new maplibregl.LngLatBounds()
    if (origin) bounds.extend(coordinates(origin))
    fastest.forEach(({ hospital }) => bounds.extend(coordinates(hospital)))
    const fit = () => {
      if (box.clientHeight < 190 || box.clientWidth < 120) return
      preview.resize()
      preview.fitBounds(bounds, {
        maxZoom: 15, duration: 0,
        padding: { top: 132, bottom: 56, left: 39, right: 39 },
      })
      const start = origin ? preview.project(coordinates(origin)) : null
      const pins: Pin[] = []
      for (const match of fastest) {
        const { x, y } = preview.project(coordinates(match.hospital))
        // Where entrances coincide, show the highest-ranked pin and keep every list row.
        if (pins.every(pin => Math.abs(pin.x - x) >= 44 || Math.abs(pin.y - y) >= 48)) {
          pins.push({ ...match, x, y })
        }
      }
      setPositions({ start, pins })
    }
    fit()
    const resize = new ResizeObserver(fit)
    resize.observe(box)
    return () => resize.disconnect()
  }, [matches, origin])

  return (
    <div className="nearby-overview">
      <div ref={container} className="nearby-map" />
      {unavailable ? <p className="nearby-unavailable">Map unavailable. Use the list below.</p> : (
        <>
          {positions?.start && (
            <span className={fromMap ? 'nearby-origin is-centre' : 'nearby-origin'}
              style={{ left: positions.start.x, top: positions.start.y }} aria-hidden>
              {fromMap && <Crosshair size={18} />}
            </span>
          )}
          {positions?.pins.map(({ hospital, rank, x, y }) => (
            <button key={hospital.id} className="nearby-pin" type="button"
              aria-label={`Open hospital ${rank}, ${hospital.name}`} title={hospital.name}
              style={{ left: x, top: y }} onClick={() => onSelect(hospital)}>
              <span className="nearby-rank" data-colour={rank % 3}><span>{rank}</span></span>
            </button>
          ))}
        </>
      )}
    </div>
  )
}
