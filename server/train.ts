// Demo training: from a starting point, take every hospital within 3 km (at least the 5 nearest), follow the BMTC buses that run
// along each drive for a set time, and keep the median speed they showed on every road segment. A segment of a drive
// that no bus was matched to gets the median speed of all buses seen along that drive, marked as estimated. Learned
// speeds are saved to data/trained-speeds.json and used wherever there is no live reading. This is a speed snapshot for one
// stretch of one day, not a time-of-day model (that needs days of data). Bus traces (where each bus drove, at what
// speed) within 4 km are saved too, for a detailed heatmap along real streets.
import fs from 'node:fs'
import path from 'node:path'
import type { BmtcFeed, Corridor, SpeedSample } from './bmtc.ts'
import { haversineM, type RoadGraph, type SegmentPrediction } from './graph.ts'
import type { PlacedHospital } from './hospitals.ts'
import { etasFrom, findRoutes } from './routing.ts'

const FILE = path.resolve(process.cwd(), 'data', 'trained-speeds.json')
const RADIUS_M = 3000 // train on every hospital this close
const MIN_HOSPITALS = 5
const TRACE_M = 4000 // keep bus traces this close to the starting point
const MAX_TRACES = 20_000 // newest kept; ~1 MB saved
const WAYPOINT_M = 1500 // bus routes are looked up between stops this far apart along each drive

interface Learned { kph: number; n: number; estimated?: true }
interface Session {
  origin: [number, number]
  started_at: number
  ends_at: number
  hospitals: { id: string; name: string; eta_min: number; segment_ids: string[] }[]
  samples: Map<string, number[]>
  traces: number[][] // [lat1, lon1, lat2, lon2, kph]
  byDrive: Map<string, number[]> // corridor id 'to-<hospital id>' -> every speed seen along that drive
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
}

/** The straight line from a to b as points at most `every` metres apart: real roads to a nearby hospital run close to
 * it, unlike the synthetic grid's staircase, so bus routes are looked up along it. */
export function straight(a: [number, number], b: [number, number], every = WAYPOINT_M): [number, number][] {
  const n = Math.max(1, Math.ceil(haversineM(a[0], a[1], b[0], b[1]) / every))
  return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n] as [number, number])
}

export class Trainer {
  learned = new Map<string, Learned>()
  traces: number[][] = []
  trainedAt: string | null = null
  private session: Session | null = null

  constructor() {
    try {
      const saved = JSON.parse(fs.readFileSync(FILE, 'utf8')) as { trained_at: string; segments: Record<string, Learned>; traces?: number[][] }
      this.learned = new Map(Object.entries(saved.segments))
      this.traces = saved.traces ?? []
      this.trainedAt = saved.trained_at
    } catch {
      // nothing trained yet
    }
  }

  /** Plan the drives to the hospitals around `origin` and have the bus feed follow buses along them. */
  start(G: RoadGraph, originNode: number, origin: [number, number], hospitals: PlacedHospital[], preds: Map<string, SegmentPrediction>, rain: number, feed: BmtcFeed, minutes: number) {
    const etas = etasFrom(G, originNode, preds, rain)
    const reachable = hospitals.filter((h) => etas.has(h.node)).sort((a, b) => etas.get(a.node)! - etas.get(b.node)!)
    const within = reachable.filter((h) => haversineM(origin[0], origin[1], h.lat, h.lon) <= RADIUS_M)
    const chosen = within.length >= MIN_HOSPITALS ? within : reachable.slice(0, MIN_HOSPITALS)
    if (!chosen.length) throw new Error('No hospital reachable from here on the road network')
    // a hospital on the same grid point as the start has no drive, but its corridor still finds the buses near it
    const drives = chosen.map((h) => ({ h, r: findRoutes(G, originNode, h.node, preds, 1, true, rain)[0] ?? null }))
    const corridors: Corridor[] = drives.map(({ h }) => ({ corridor_id: `to-${h.id}`, polyline: straight(origin, [h.lat, h.lon]) }))
    feed.addCorridors(corridors)
    const now = Date.now()
    this.session = {
      origin,
      started_at: now,
      ends_at: now + minutes * 60_000,
      hospitals: drives.map(({ h, r }) => ({ id: h.id, name: h.name, eta_min: r ? Math.round(r.eta_s / 60) : 0, segment_ids: r?.segment_ids ?? [] })),
      samples: new Map(),
      traces: [],
      byDrive: new Map(),
    }
    return this.status()
  }

  /** New bus samples from one feed poll; learned speeds and the saved file follow along while training runs. */
  record(samples: SpeedSample[]) {
    const s = this.session
    if (!s || Date.now() > s.ends_at || !samples.length) return
    for (const x of samples) {
      s.samples.set(x.segment_id, [...(s.samples.get(x.segment_id) ?? []), x.kph])
      if (x.from && x.to && haversineM(s.origin[0], s.origin[1], x.to[0], x.to[1]) <= TRACE_M) {
        s.traces.push([...x.from, ...x.to, x.kph].map((v, i) => Number(v.toFixed(i < 4 ? 5 : 1))))
      }
      if (x.corridor_id?.startsWith('to-')) s.byDrive.set(x.corridor_id, [...(s.byDrive.get(x.corridor_id) ?? []), x.kph])
    }
    this.learned = new Map([...s.samples].map(([sid, v]) => [sid, { kph: Number(median(v).toFixed(1)), n: v.length }]))
    for (const h of s.hospitals) {
      const along = s.byDrive.get(`to-${h.id}`) ?? []
      if (along.length < 3) continue // too few buses on this drive to estimate from
      for (const sid of h.segment_ids) {
        if (!this.learned.has(sid)) this.learned.set(sid, { kph: Number(median(along).toFixed(1)), n: along.length, estimated: true })
      }
    }
    if (s.traces.length > MAX_TRACES) s.traces.splice(0, s.traces.length - MAX_TRACES)
    this.traces = s.traces
    this.trainedAt = new Date().toISOString()
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(FILE, JSON.stringify({ trained_at: this.trainedAt, origin: s.origin, segments: Object.fromEntries(this.learned), traces: this.traces }))
  }

  status() {
    const s = this.session
    const now = Date.now()
    return {
      state: !s ? (this.learned.size ? 'trained' : 'idle') : now < s.ends_at ? 'training' : 'done',
      trained_at: this.trainedAt,
      segments_learned: this.learned.size,
      traces: this.traces.length,
      samples: [...this.learned.values()].reduce((n, l) => n + (l.estimated ? 0 : l.n), 0),
      ...(s && {
        origin: s.origin,
        started_at: new Date(s.started_at).toISOString(),
        ends_at: new Date(s.ends_at).toISOString(),
        minutes_left: Math.max(0, Math.ceil((s.ends_at - now) / 60_000)),
        hospitals: s.hospitals.map((h) => {
          const measured = h.segment_ids.filter((sid) => this.learned.has(sid) && !this.learned.get(sid)!.estimated).length
          const estimated = h.segment_ids.filter((sid) => this.learned.get(sid)?.estimated).length
          return {
            id: h.id, name: h.name, eta_min: h.eta_min, road_segments: h.segment_ids.length,
            segments_with_bus_data: measured, segments_estimated: estimated, buses_seen_along_drive: s.byDrive.get(`to-${h.id}`)?.length ?? 0,
          }
        }),
      }),
    }
  }
}
