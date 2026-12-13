export type Horizon = 0 | 15 | 30 | 45 | 60
export const HORIZONS: Horizon[] = [0, 15, 30, 45, 60]

export const CITY_LAT = 12.9716
export const CITY_LON = 77.5946
export const SIGNAL_DELAY_S = 10.0
export const CROSSING_DELAY_S = 45.0

const DEFAULT_KPH: Record<string, number> = {
  motorway: 80,
  trunk: 60,
  primary: 50,
  secondary: 40,
  tertiary: 30,
}

const FLOOD_PRONE = [
  'silk board',
  'hebbal',
  'outer ring road',
  'bellandur',
  'kr puram',
  'iblur',
  'marathahalli',
]

export interface GraphNode {
  id: number
  lat: number
  lon: number
  signal: boolean
  delay_s: number
}

export interface GraphEdge {
  segment_id: string
  u: number
  v: number
  length: number
  free_flow_kph: number
  highway: string
  coords: [number, number][]
  flood_prone: boolean
  crossings: number
  delay_s: number
  name: string
}

export interface RoadGraph {
  source: 'synthetic'
  nodes: Map<number, GraphNode>
  adj: Map<number, GraphEdge[]>
  edges: GraphEdge[]
  edgeById: Map<string, GraphEdge>
}

export function haversineM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = Math.PI / 180
  const p1 = lat1 * r
  const p2 = lat2 * r
  const a =
    Math.sin((p2 - p1) / 2) ** 2 +
    Math.cos(p1) * Math.cos(p2) * Math.sin(((lon2 - lon1) * r) / 2) ** 2
  return 2 * 6371000.0 * Math.asin(Math.sqrt(a))
}

function roadNameForLine(line: number, horizontal: boolean, n: number): { name: string; hw: string } {
  if (horizontal) {
    if (line === 6) return { name: 'Silk Board Outer Ring Road', hw: 'trunk' }
    if (line === 7) return { name: 'Bellandur Outer Ring Road', hw: 'trunk' }
    if (line === 11) return { name: 'MG Road', hw: 'primary' }
    if (line === 12) return { name: 'Old Airport Road', hw: 'primary' }
    if (line === 14) return { name: 'Marathahalli Bridge Road', hw: 'trunk' }
    if (line === 16) return { name: 'KR Puram Outer Ring Road', hw: 'trunk' }
    if (line === 19) return { name: 'Hebbal Outer Ring Road', hw: 'trunk' }
    if (line % 4 === 0) return { name: `Cross Arterial ${line}`, hw: 'secondary' }
    return { name: `Cross Road ${line}`, hw: 'tertiary' }
  }
  if (line === 5) return { name: 'Mysuru Road', hw: 'trunk' }
  if (line === 8) return { name: 'Tumkur Road', hw: 'trunk' }
  if (line === 11) return { name: 'Bellary Road', hw: 'trunk' }
  if (line === 12) return { name: 'Bannerghatta Road', hw: 'primary' }
  if (line === 14) return { name: 'Hosur Road', hw: 'trunk' }
  if (line === 16) return { name: 'Indiranagar 100ft Road', hw: 'primary' }
  if (line === 18) return { name: 'Sarjapura Road', hw: 'primary' }
  if (line === n - 1) return { name: 'Iblur Ring Road', hw: 'trunk' }
  if (line % 4 === 0) return { name: `Main Arterial ${line}`, hw: 'secondary' }
  return { name: `Sector Road ${line}`, hw: 'tertiary' }
}

const CROSSING_CELLS = new Set(['19-11', '16-18', '15-8', '7-18', '12-6'])

export function buildBengaluruGraph(n = 24): RoadGraph {
  // Covers ~12.86..13.08 lat, ~77.49..77.72 lon (~1 km spacing across Bengaluru)
  const latStep = 0.0095
  const lonStep = 0.0098
  const nodes = new Map<number, GraphNode>()
  const adj = new Map<number, GraphEdge[]>()
  const edges: GraphEdge[] = []
  const edgeById = new Map<string, GraphEdge>()

  const nid = (i: number, j: number) => i * n + j + 1

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const id = nid(i, j)
      const signal = i % 3 === 0 && j % 3 === 0
      nodes.set(id, {
        id,
        lat: Number((CITY_LAT + (i - n / 2) * latStep).toFixed(6)),
        lon: Number((CITY_LON + (j - n / 2) * lonStep).toFixed(6)),
        signal,
        delay_s: signal ? SIGNAL_DELAY_S : 0,
      })
      adj.set(id, [])
    }
  }

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      for (const [di, dj] of [
        [0, 1],
        [1, 0],
      ] as const) {
        if (i + di >= n || j + dj >= n) continue
        const a = nid(i, j)
        const b = nid(i + di, j + dj)
        const na = nodes.get(a)!
        const nb = nodes.get(b)!
        const horizontal = dj === 1
        const line = horizontal ? i : j
        const { name, hw } = roadNameForLine(line, horizontal, n)
        const floodProne = FLOOD_PRONE.some((f) => name.toLowerCase().includes(f))
        const crossings = CROSSING_CELLS.has(`${i}-${j}`) ? 1 : 0
        const len = haversineM(na.lat, na.lon, nb.lat, nb.lon)
        const ff = DEFAULT_KPH[hw] ?? 30

        for (const [u, v] of [
          [a, b],
          [b, a],
        ] as const) {
          const nu = nodes.get(u)!
          const nv = nodes.get(v)!
          const segId = `${u}-${v}-0`
          const edge: GraphEdge = {
            segment_id: segId,
            u,
            v,
            length: len,
            free_flow_kph: ff,
            highway: hw,
            coords: [
              [nu.lat, nu.lon],
              [nv.lat, nv.lon],
            ],
            flood_prone: floodProne,
            crossings,
            delay_s: crossings * CROSSING_DELAY_S,
            name,
          }
          edges.push(edge)
          edgeById.set(segId, edge)
          adj.get(u)!.push(edge)
        }
      }
    }
  }

  return { source: 'synthetic', nodes, adj, edges, edgeById }
}

export function nearestNode(G: RoadGraph, lat: number, lon: number): { nodeId: number; distM: number } {
  let bestId = -1
  let bestD = Infinity
  for (const node of G.nodes.values()) {
    const d = haversineM(lat, lon, node.lat, node.lon)
    if (d < bestD) {
      bestD = d
      bestId = node.id
    }
  }
  return { nodeId: bestId, distM: bestD }
}

export function nearestSegment(G: RoadGraph, lat: number, lon: number): string | null {
  let best: string | null = null
  let bestD = Infinity
  for (const e of G.edges) {
    for (const [clat, clon] of e.coords) {
      const d = haversineM(lat, lon, clat, clon)
      if (d < bestD) {
        bestD = d
        best = e.segment_id
      }
    }
  }
  return best
}

export interface SegmentPrediction {
  segment_id: string
  speed_kph: number
  free_flow_kph: number
  confidence: number
  level: 'green' | 'yellow' | 'orange' | 'red' | 'grey'
}

export function congestionLevel(speed: number, freeFlow: number, confidence: number): SegmentPrediction['level'] {
  if (confidence < 0.3) return 'grey'
  const r = speed / freeFlow
  if (r >= 0.75) return 'green'
  if (r >= 0.5) return 'yellow'
  if (r >= 0.3) return 'orange'
  return 'red'
}

function hashUnit(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967295
}

export function predictHorizon(
  G: RoadGraph,
  now: Date,
  horizonMin: Horizon,
  rainMmH: number,
): Map<string, SegmentPrediction> {
  const target = new Date(now.getTime() + horizonMin * 60_000)
  // IST = UTC + 5h30m
  const ist = new Date(target.getTime() + 330 * 60_000)
  const hr = ist.getUTCHours() + ist.getUTCMinutes() / 60
  const weekday = ist.getUTCDay() >= 1 && ist.getUTCDay() <= 5 ? 1 : 0.55

  // Morning and evening rush-hour dips (matches goldenpath/prediction.py)
  const dip =
    (0.45 * Math.exp(-(((hr - 9.5) / 1.3) ** 2)) + 0.5 * Math.exp(-(((hr - 19.0) / 1.6) ** 2))) *
    weekday
  const rainFactor = 1 - Math.min(0.35, 0.04 * rainMmH)
  const out = new Map<string, SegmentPrediction>()

  for (const e of G.edges) {
    const sens = 0.65 + 0.7 * hashUnit(e.segment_id)
    // Add a slow time-varying corridor wave so routes re-evaluated over time stay realistic
    const wave = 0.08 * Math.sin(target.getTime() / 600_000 + hashUnit(e.name || e.segment_id) * 6.28)
    // Make arterial junctions like Silk Board / Outer Ring Road / Bellandur slightly heavier during peak
    const hotspot = e.flood_prone ? 0.14 : 0
    const ratio = Math.max(0.15, Math.min(1.02, (1 - sens * dip - hotspot) * rainFactor + wave))
    const speedKph = Math.max(3, ratio * e.free_flow_kph)
    const isMajor = e.highway !== 'tertiary'
    const baseConf = isMajor ? 0.65 + 0.3 * hashUnit(`c:${e.segment_id}`) : 0.22
    const conf = Number((baseConf * (1 - 0.3 * (horizonMin / 60))).toFixed(2))
    out.set(e.segment_id, {
      segment_id: e.segment_id,
      speed_kph: Number(speedKph.toFixed(1)),
      free_flow_kph: e.free_flow_kph,
      confidence: conf,
      level: congestionLevel(speedKph, e.free_flow_kph, conf),
    })
  }
  return out
}
