import { useMemo, useRef, useState } from 'react'
import { Check, ChevronRight, CircleHelp, ExternalLink, MapPin, Navigation, Phone, Search, SlidersHorizontal, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { Drawer, DrawerDescription, DrawerHeader, DrawerPanel, DrawerPopup, DrawerTitle } from '@/components/ui/drawer'
import { Spinner } from '@/components/ui/spinner'
import { HospitalPreview } from './HospitalPreview'
import type { Fact, Hospital, HospitalLabels } from './api'

const minutes = (s?: number | null) => (s == null ? '–' : `${Math.max(1, Math.round(s / 60))} min`)
const when = (d: string | null) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const telHref = (n: string) => `tel:${n.split(/[;,/]/)[0].replace(/[^\d+]/g, '')}` // OSM may hold several numbers

/** One fact with how far it can be trusted: the crew must see the difference between "checked" and "someone tagged it". */
export function FactLine({ label, fact }: { label: string; fact: Fact }) {
  const { available, status } = fact
  const icon = available === true ? <Check className="size-4" aria-hidden /> : available === false ? <X className="size-4" aria-hidden /> : <CircleHelp className="size-4" aria-hidden />
  const tone = status === 'verified' ? (available ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700')
    : status === 'unverified' ? 'bg-amber-100 text-amber-700' : 'bg-zinc-100 text-zinc-400'
  const text = status === 'verified'
    ? `${available ? 'Available' : 'Not available'} · verified ${when(fact.checked_on)}${fact.checked_by ? ` by ${fact.checked_by}` : ''} (${fact.source})`
    : status === 'unverified' ? `${available ? 'Listed' : 'Listed as not available'} on OpenStreetMap · not verified` : 'Not checked'
  return (
    <li className="flex items-start gap-3 py-2">
      <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${tone}`}>{icon}</span>
      <div className="min-w-0">
        <p className={`text-sm font-medium ${status === 'unknown' ? 'text-zinc-500' : ''}`}>{label}</p>
        <p className="text-xs text-zinc-500">{text}</p>
      </div>
    </li>
  )
}

/** Facility badges for a list row: only what is (said to be) available; verified ones solid. */
function Chips({ h, labels }: { h: Hospital; labels: HospitalLabels }) {
  const facts = Object.entries({ ...h.facilities, ...h.schemes }).filter(([, f]) => f.available)
  if (!facts.length) return <p className="text-xs text-zinc-600">No facilities checked yet</p>
  return (
    <div className="flex flex-wrap gap-1">
      {facts.map(([k, f]) => (
        <Badge key={k} variant={f.status === 'verified' ? 'success' : 'warning'} size="sm">
          {f.status === 'verified' ? '✓ ' : '? '}{(labels.facilities[k] ?? labels.schemes[k] ?? k).split(' (')[0]}
        </Badge>
      ))}
    </div>
  )
}

type ListProps = {
  open: boolean
  onOpenChange: (o: boolean) => void
  labels: HospitalLabels | null
  origin: { lat: number; lon: number } | null
  hospitals: Hospital[] | null
  error: string | null
  offline: boolean
  estimate: string
  fromMap: boolean
  needs: string[]
  onNeeds: (n: string[]) => void
  onSelect: (h: Hospital) => void
}


export function HospitalList({ open, onOpenChange, labels, hospitals, error, offline, estimate, fromMap, origin, needs, onNeeds, onSelect }: ListProps) {
  const [query, setQuery] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const close = useRef<HTMLButtonElement>(null)
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return hospitals?.map((hospital, index) => ({ hospital, rank: index + 1 })).filter(({ hospital }) =>
      [hospital.name, hospital.address, ...hospital.osm_specialities].join(' ').toLowerCase().includes(needle)) ?? []
  }, [hospitals, query])
  const toggle = (k: string) => onNeeds(needs.includes(k) ? needs.filter((n) => n !== k) : [...needs, k])
  const filters = labels && { ...labels.facilities, ...labels.schemes }
  const active = needs.map(key => (filters?.[key] ?? key).split(' (')[0]).join(', ')
  const title = offline ? 'Saved hospitals' : fromMap ? 'Hospitals near map centre' : 'Hospitals near you'

  return (
    <Drawer open={open} onOpenChange={value => {
      if (!value) {
        setQuery('')
        setFiltersOpen(false)
      }
      onOpenChange(value)
    }}>
      <DrawerPopup variant="inset" className="nearby-panel" initialFocus={close}>
        <DrawerPanel className="p-0" scrollFade={false}>
          <div className="nearby-search">
            <label>
              <input type="search" aria-label="Search listed hospitals" placeholder="Search hospitals"
                value={query} onChange={event => setQuery(event.target.value)} />
              <Search size={18} strokeWidth={1.6} aria-hidden />
            </label>
            <button ref={close} type="button" aria-label="Close hospitals" onClick={() => {
              setQuery('')
              setFiltersOpen(false)
              onOpenChange(false)
            }}><X size={18} aria-hidden /></button>
          </div>
          {open && matches.length > 0 && !error && (
            <HospitalPreview matches={matches} origin={offline ? null : origin} fromMap={fromMap} onSelect={onSelect} />
          )}
          <div className="nearby-content">
            <div className="nearby-heading">
              <DrawerTitle>{title}</DrawerTitle>
              {filters && (
                <button type="button" onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen}
                  aria-controls="hospital-filters" aria-label={`Facility filters${active ? ', ' + active : ''}`}>
                  <SlidersHorizontal size={16} aria-hidden />
                  Filters{needs.length > 0 && ` (${needs.length})`}
                </button>
              )}
            </div>
            <DrawerDescription className="nearby-source">
              <span role="status" className={offline || fromMap || estimate.includes('Stale') ? 'is-warning' : ''}>
                {estimate || (error ? 'No estimates available' : 'Checking travel times…')}
              </span>
              {offline ? 'Saved list. Times and coverage may have changed.' : fromMap ? 'GPS unavailable here. Move the main map to change the origin.' : ''}
              {active && !filtersOpen && <span className="block">Listed for {active} · may be unverified</span>}
            </DrawerDescription>
            {filters && (
              <div id="hospital-filters" hidden={!filtersOpen}>
                <div className="nearby-filters" role="group" aria-label="Must have">
                  {Object.entries(filters).map(([k, label]) => (
                    <button key={k} type="button" aria-pressed={needs.includes(k)} onClick={() => toggle(k)}>
                      {label.split(' (')[0]}
                    </button>
                  ))}
                </div>
                {needs.length > 0 && <p className="text-xs text-zinc-600">Every selected facility must be listed, verified or not. Unchecked hospitals are hidden.</p>}
              </div>
            )}
            {error ? <p role="alert" className="text-sm text-red-700">{error}</p>
              : !hospitals ? <p className="flex items-center gap-2 text-sm text-zinc-600"><Spinner /> Finding hospitals…</p>
              : !matches.length && !!query.trim() ? <button type="button" onClick={() => setQuery('')} className="min-h-11 underline">No matches · Clear search</button>
              : offline && !hospitals.length ? <p>No saved matches. Reconnect to update the list.</p>
              : !hospitals.length ? <p className="text-sm text-zinc-600">No hospital within an hour has all of these listed. Remove a filter.</p>
              : (
                <ul className="nearby-results" aria-label="Hospitals ranked by predicted travel time">
                  {matches.map(({ hospital: h, rank }) => (
                    <li key={h.id}>
                      <button type="button" onClick={() => onSelect(h)}>
                        <span className="nearby-rank" data-colour={rank % 3}>{rank}</span>
                        <span className="nearby-name">
                          <strong>{h.name}</strong>
                          <span className="nearby-time">{h.eta_s == null ? 'ETA unavailable' : `${minutes(h.eta_s)} estimated`}</span>
                        </span>
                        <span className="nearby-action"><ChevronRight size={17} aria-hidden /></span>
                      </button>
                      {h.phone?.status === 'verified' && (
                        <a href={telHref(h.phone.number)} aria-label={`Call ${h.name}, verified number`}>
                          <span className="nearby-action"><Phone size={15} aria-hidden /></span>
                        </a>
                      )}
                      {labels && <div className="nearby-facts"><Chips h={h} labels={labels} /></div>}
                    </li>
                  ))}
                </ul>
              )}
            <p className="mt-4 text-xs text-zinc-600">✓ verified by a person · ? listed on OpenStreetMap, not verified. Free beds are not shown. No public live source exists.</p>
          </div>
        </DrawerPanel>
      </DrawerPopup>
    </Drawer>
  )
}

type PanelProps = {
  hospital: Hospital | null
  labels: HospitalLabels | null
  onOpenChange: (o: boolean) => void
  onRoute: (h: Hospital) => void
  estimate: string
  fromMap: boolean
}

export function HospitalPanel({ hospital: h, labels, onOpenChange, onRoute, estimate, fromMap }: PanelProps) {
  return (
    <Drawer open={!!h} onOpenChange={onOpenChange}>
      <DrawerPopup showBar>
        {h && labels && (
          <>
            <DrawerHeader>
              <DrawerTitle>{h.name}</DrawerTitle>
              <DrawerDescription>
                {h.eta_s != null && <strong className="text-zinc-900">{minutes(h.eta_s)} · {estimate || (fromMap ? 'from the map centre' : 'away')} · </strong>}
                {h.address ?? 'No address on record'}
              </DrawerDescription>
            </DrawerHeader>
            <DrawerPanel className="space-y-4">
              <div className="flex gap-2">
                <button type="button" onClick={() => onRoute(h)} className={buttonVariants({ variant: 'destructive', size: 'lg', className: 'flex-1' })}>
                  <Navigation aria-hidden /> Route here
                </button>
                {h.phone && (
                  <a href={telHref(h.phone.number)} className={buttonVariants({ variant: 'outline', size: 'lg', className: 'flex-1' })}>
                    <Phone aria-hidden /> Call
                  </a>
                )}
              </div>
              {h.phone && (
                <p className="text-xs text-zinc-500">
                  {h.phone.number} · {h.phone.status === 'verified' ? `verified ${when(h.phone.checked_on)}` : 'from OpenStreetMap, not verified'}
                </p>
              )}

              <section aria-labelledby="fac">
                <h3 id="fac" className="text-sm font-semibold">Facilities</h3>
                <ul className="divide-y">
                  {Object.entries(labels.facilities).map(([k, label]) => <FactLine key={k} label={label} fact={h.facilities[k]} />)}
                  {Object.entries(labels.schemes).map(([k, label]) => <FactLine key={k} label={label} fact={h.schemes[k]} />)}
                </ul>
              </section>

              <section className="space-y-1 text-sm">
                <h3 className="font-semibold">Emergency entrance</h3>
                <p className="flex items-start gap-2 text-zinc-600">
                  <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {h.entrance
                    ? `${h.entrance.status === 'verified' ? `Verified ${when(h.entrance.checked_on)} (${h.entrance.source})` : 'From OpenStreetMap, not verified'}. Routes go to it.`
                    : 'Not known. Routes go to the hospital building; the emergency gate may be elsewhere.'}
                </p>
              </section>

              {(h.osm_specialities.length > 0 || h.operator_type || h.beds_total) && (
                <section className="space-y-1 text-sm">
                  <h3 className="font-semibold">Also on OpenStreetMap (not verified)</h3>
                  {h.osm_specialities.length > 0 && <p className="text-zinc-600">Specialities: {h.osm_specialities.join(', ')}</p>}
                  {h.operator_type && <p className="text-zinc-600">Run by: {h.operator_type}</p>}
                  {h.beds_total && <p className="text-zinc-600">Beds in total: {h.beds_total} (not free beds)</p>}
                </section>
              )}

              {h.website && (
                <a href={h.website.startsWith('http') ? h.website : `https://${h.website}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-blue-600 underline">
                  Website <ExternalLink className="size-3.5" aria-hidden />
                </a>
              )}
              <p className="text-xs text-zinc-400">
                {h.verified_count ? `${h.verified_count} fact${h.verified_count > 1 ? 's' : ''} checked by a person.` : 'Nothing here has been checked by a person yet.'}{' '}
                Free beds and doctors on duty are not shown: there is no public live source.
              </p>
            </DrawerPanel>
          </>
        )}
      </DrawerPopup>
    </Drawer>
  )
}
