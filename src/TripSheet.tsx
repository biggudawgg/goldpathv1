import { useEffect, useState, type ReactNode } from 'react'
import { Ambulance, ChevronUp, Crosshair, GitFork, Hospital, MapPin, Route as RouteIcon, Timer, TimerReset, TrainFront, TrafficCone, X, type LucideIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Drawer, DrawerDescription, DrawerHeader, DrawerPanel, DrawerPopup, DrawerTitle } from '@/components/ui/drawer'
import type { RouteResponse, Trip } from './api'
import type { Fix } from './track'

type Props = {
  holdControl: ReactNode
  trip: Trip | null
  route: RouteResponse | null
  routeError: string | null
  routeVersion: number
  fix: Fix | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onCancel: () => void
  onHospitalInfo?: () => void
  patient?: string | null
}

/** Contract rule: badge anything that isn't fresh live data. */
export function DataBadge({ route }: { route: RouteResponse }) {
  if (route.data_source === 'live' && !route.stale) return <Badge variant="success" data-traffic="live">Live traffic</Badge>
  return <Badge variant="warning">{route.stale ? 'Stale traffic data' : `${route.data_source[0].toUpperCase()}${route.data_source.slice(1)} traffic`}</Badge>
}

function useNow(everyMs: number) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), everyMs)
    return () => clearInterval(t)
  }, [everyMs])
  return now
}


function Metric({ icon: Icon, label, colour, value, unit }: {
  icon: LucideIcon, label: string, colour: string, value: string | number, unit?: string
}) {
  return (
    <span className="trip-metric">
      <span><Icon aria-hidden size={14} color={colour} strokeWidth={2.3} />{label}</span>
      <strong>{value}{unit && <small> {unit}</small>}</strong>
    </span>
  )
}

function RouteMetrics({ route, expanded = false }: { route: RouteResponse | null; expanded?: boolean }) {
  const best = route?.best
  return (
    <span className="trip-metrics">
      <Metric icon={Timer} label="Travel time" colour="#3b65a5" value={best ? Math.max(1, Math.round(best.eta_s / 60)) : '–'} unit="min" />
      <Metric icon={RouteIcon} label="Distance" colour="#138057" value={best ? (best.distance_m / 1000).toFixed(1) : '–'} unit="km" />
      {expanded && route && best && (
        <>
          <Metric icon={TrafficCone} label="Traffic signals" colour="#cb590e" value={best.signals} />
          <Metric icon={TrainFront} label="Rail crossings" colour="#cb590e" value={best.level_crossings} />
          <Metric icon={TimerReset} label="Saved vs shortest" colour="#00889c"
            value={route.time_saved_s > 0 && route.time_saved_s < 60 ? '<1' : Math.max(0, Math.round(route.time_saved_s / 60))} unit="min" />
          <Metric icon={GitFork} label="Alternatives" colour="#238451" value={route.alternatives.length} />
        </>
      )}
    </span>
  )
}

export function TripSheet({ holdControl, trip, route, routeError, routeVersion, fix, open, onOpenChange, onCancel, onHospitalInfo, patient }: Props) {
  const now = useNow(30_000)
  const stamp = (time: Date) => time.toLocaleString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  })

  if (!trip) {
    return (
      <section className="trip-glass trip-start" aria-label="Current position">
        <div className="trip-heading">
          <span className="trip-symbol"><MapPin size={22} aria-hidden /></span>
          <div>
            <strong>Tap the map to choose a destination</strong>
            <span>{stamp(now)}</span>
          </div>
        </div>
        <p className="trip-coordinate">
          <Crosshair size={15} aria-hidden />{fix ? `${fix.lat.toFixed(5)}, ${fix.lon.toFixed(5)}` : 'Waiting for GPS…'}
        </p>
      </section>
    )
  }

  const label = trip.hospital_id ? trip.label : route?.destination_road ? `Near ${route.destination_road}` : trip.label
  const phase = trip.started ? 'En route' : 'Route preview'
  // Never show an old estimate as live when a recheck has failed.
  const current = routeError ? null : route
  const icon = <span className="trip-symbol"><Ambulance size={23} aria-hidden /></span>
  const status = current ? <DataBadge route={current} /> : null
  const warning = routeError && <span role="alert" className="trip-error">{routeError}</span>

  return (
    <>
      <section className="trip-glass trip-peek" aria-label={phase}>
        <button className="trip-expand" type="button" onClick={() => onOpenChange(true)}
          aria-label={`Trip to ${label}. Open details`} aria-expanded={open}>
          <span className="trip-heading">
            {icon}
            <span>
              <strong>{label}</strong>
              <span>{phase}</span>
              {patient && <span className="truncate">Patient · {patient}</span>}
            </span>
          </span>
          <RouteMetrics key={routeVersion} route={current} />
          <span className="trip-hint">
            {status}
            <span>{trip.started ? 'Trip details' : 'Review route'} <ChevronUp size={15} aria-hidden /></span>
          </span>
          {warning}
        </button>
        <button type="button" onClick={onCancel} className="trip-cancel" aria-label="Cancel trip">
          <X size={18} aria-hidden />
        </button>
      </section>

      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerPopup showBar variant="inset" className="trip-panel trip-glass">
          <DrawerHeader className="trip-heading">
            {icon}
            <div>
              <DrawerTitle>{label}</DrawerTitle>
              <DrawerDescription>{phase} · {stamp(new Date(trip.created_at))}</DrawerDescription>
            </div>
            {status}
          </DrawerHeader>
          <DrawerPanel className="trip-details" scrollFade={false}>
            <RouteMetrics route={current} expanded />
            {warning}
            {current && (
              <>
                {current.best.level_crossings > 0 && <p className="trip-warning">This route includes railway level crossings.</p>}
                {!!current.best.reasons.length && (
                  <ul className="space-y-1.5">
                    {current.best.reasons.map((reason) => (
                      <li key={reason} className="flex gap-2 text-sm text-zinc-700">
                        <RouteIcon className="mt-0.5 size-4 shrink-0 text-blue-600" aria-hidden />{reason}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="trip-updated">Updated {new Date(current.generated_at).toLocaleTimeString()} · checked every 30 s</p>
              </>
            )}
            <p className="trip-coordinate">
              <MapPin size={15} aria-hidden />{trip.destination[0].toFixed(5)}, {trip.destination[1].toFixed(5)}
            </p>
            {patient && <p className="text-sm break-words">Patient · {patient}</p>}
            {onHospitalInfo && (
              <button type="button" onClick={onHospitalInfo} className="trip-hospital">
                <Hospital size={16} aria-hidden /> Hospital facilities and phone
              </button>
            )}
          </DrawerPanel>
          <div className="trip-controls">
            <button type="button" onClick={() => onOpenChange(false)}>Back to map</button>
            {holdControl}
          </div>
        </DrawerPopup>
      </Drawer>
    </>
  )
}
