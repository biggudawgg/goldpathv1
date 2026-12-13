import { type GraphEdge, type RoadGraph, type SegmentPrediction } from './graph.ts'

export const EMERGENCY_SPEED_FACTOR = 1.2
export const FLOOD_RAIN_MM_H = 5.0
export const CONGESTED_RATIO = 0.5
export const MIN_KPH = 3.0

function effectiveSpeed(edge: GraphEdge, preds: Map<string, SegmentPrediction>, rainMmH: number): number {
  const pred = preds.get(edge.segment_id)?.speed_kph ?? edge.free_flow_kph
  const v = pred * Math.max(0.5, 1 - 0.03 * rainMmH)
  return Math.max(MIN_KPH, Math.min(v * EMERGENCY_SPEED_FACTOR, edge.free_flow_kph))
}

class MinHeap<T> {
  private data: { key: number; val: T }[] = []

  get size() {
    return this.data.length
  }

  push(key: number, val: T) {
    this.data.push({ key, val })
    this.bubbleUp(this.data.length - 1)
  }

  pop(): { key: number; val: T } | undefined {
    const top = this.data[0]
    const last = this.data.pop()
    if (this.data.length && last) {
      this.data[0] = last
      this.sinkDown(0)
    }
    return top
  }

  private bubbleUp(i: number) {
    while (i > 0) {
      const p = (i - 1) >> 1
      if (this.data[p].key <= this.data[i].key) break
      ;[this.data[p], this.data[i]] = [this.data[i], this.data[p]]
      i = p
    }
  }

  private sinkDown(i: number) {
    const n = this.data.length
    while (true) {
      let min = i
      const l = 2 * i + 1
      const r = 2 * i + 2
      if (l < n && this.data[l].key < this.data[min].key) min = l
      if (r < n && this.data[r].key < this.data[min].key) min = r
      if (min === i) break
      ;[this.data[min], this.data[i]] = [this.data[i], this.data[min]]
      i = min
    }
  }
}

function dijkstraPath(
  G: RoadGraph,
  origin: number,
  dest: number,
  weightOf: (e: GraphEdge) => number | null,
  nodeDelay: boolean,
): GraphEdge[] | null {
  const dist = new Map<number, number>([[origin, 0]])
  const prev = new Map<number, GraphEdge>()
  const heap = new MinHeap<number>()
  heap.push(0, origin)

  while (heap.size > 0) {
    const cur = heap.pop()!
    if (cur.key > (dist.get(cur.val) ?? Infinity)) continue
    if (cur.val === dest) break

    for (const edge of G.adj.get(cur.val) ?? []) {
      const w = weightOf(edge)
      if (w == null) continue
      const nd = nodeDelay ? (G.nodes.get(edge.v)?.delay_s ?? 0) : 0
      const alt = cur.key + w + nd
      if (alt < (dist.get(edge.v) ?? Infinity)) {
        dist.set(edge.v, alt)
        prev.set(edge.v, edge)
        heap.push(alt, edge.v)
      }
    }
  }

  if (!prev.has(dest)) return null
  const path: GraphEdge[] = []
  let curr = dest
  while (curr !== origin) {
    const edge = prev.get(curr)
    if (!edge) return null
    path.push(edge)
    curr = edge.u
  }
  return path.reverse()
}

export function etasFrom(G: RoadGraph, origin: number, preds: Map<string, SegmentPrediction>, rainMmH: number): Map<number, number> {
  const dist = new Map<number, number>([[origin, 0]])
  const heap = new MinHeap<number>()
  heap.push(0, origin)

  while (heap.size > 0) {
    const cur = heap.pop()!
    if (cur.key > (dist.get(cur.val) ?? Infinity)) continue
    if (cur.key > 3600) break

    for (const edge of G.adj.get(cur.val) ?? []) {
      const travel = edge.length / (effectiveSpeed(edge, preds, rainMmH) / 3.6) + edge.delay_s
      const nd = G.nodes.get(edge.v)?.delay_s ?? 0
      const alt = cur.key + travel + nd
      if (alt <= 3600 && alt < (dist.get(edge.v) ?? Infinity)) {
        dist.set(edge.v, alt)
        heap.push(alt, edge.v)
      }
    }
  }
  return dist
}

export interface ComputedRoute {
  segment_ids: string[]
  coords: [number, number][]
  eta_s: number
  distance_m: number
  signals: number
  level_crossings: number
  feasible: boolean
  reasons: string[]
  extra_time_s: number
}

function scoreEdges(G: RoadGraph, edges: GraphEdge[], preds: Map<string, SegmentPrediction>, rainMmH: number) {
  let eta = 0
  let dist = 0
  let signals = 0
  let crossings = 0
  const coords: [number, number][] = []
  const segIds: string[] = []

  for (const e of edges) {
    const s = e.length / (effectiveSpeed(e, preds, rainMmH) / 3.6) + e.delay_s + (G.nodes.get(e.v)?.delay_s ?? 0)
    eta += s
    dist += e.length
    if (G.nodes.get(e.v)?.signal) signals += 1
    crossings += e.crossings
    segIds.push(e.segment_id)
    for (const c of e.coords) {
      const last = coords[coords.length - 1]
      if (!last || last[0] !== c[0] || last[1] !== c[1]) coords.push(c)
    }
  }

  return {
    segment_ids: segIds,
    coords,
    eta_s: Number(eta.toFixed(1)),
    distance_m: Number(dist.toFixed(1)),
    signals,
    level_crossings: crossings,
    feasible: true,
    reasons: [] as string[],
    extra_time_s: 0,
  }
}

export function referenceRoute(G: RoadGraph, o: number, d: number, preds: Map<string, SegmentPrediction>, rainMmH: number) {
  if (o === d) return { edges: [] as GraphEdge[], scored: scoreEdges(G, [], preds, rainMmH) }
  const edges = dijkstraPath(G, o, d, (e) => e.length, false)
  if (!edges) return null
  return { edges, scored: scoreEdges(G, edges, preds, rainMmH) }
}

export function findRoutes(
  G: RoadGraph,
  origin: number,
  dest: number,
  preds: Map<string, SegmentPrediction>,
  k = 3,
  avoidFlood = true,
  rainMmH = 0,
): ComputedRoute[] {
  if (origin === dest) {
    return [{ ...scoreEdges(G, [], preds, 0), reasons: ['Already at the destination'] }]
  }

  const flood = avoidFlood && rainMmH >= FLOOD_RAIN_MM_H
  const pen = new Map<string, number>()

  const candidates = (blockFlood: boolean): GraphEdge[][] => {
    const out: GraphEdge[][] = []
    const seen: Set<string>[] = []

    for (let attempt = 0; attempt < k + 4; attempt++) {
      const edges = dijkstraPath(
        G,
        origin,
        dest,
        (e) => {
          if (blockFlood && e.flood_prone) return null
          const p = pen.get(e.segment_id) ?? 1.0
          return (e.length / (effectiveSpeed(e, preds, rainMmH) / 3.6)) * p + e.delay_s
        },
        true,
      )
      if (!edges) break
      const ids = edges.map((e) => e.segment_id)
      const idSet = new Set(ids)
      const tooSimilar = seen.some((s) => {
        let overlap = 0
        for (const id of ids) if (s.has(id)) overlap++
        return overlap / Math.max(ids.length, 1) > 0.8
      })
      if (!tooSimilar) {
        seen.push(idSet)
        out.push(edges)
        if (out.length === k) break
      }
      for (const id of ids) {
        pen.set(id, (pen.get(id) ?? 1.0) * 1.6)
      }
    }
    return out
  }

  let cs = candidates(flood)
  let warn = false
  if (cs.length === 0 && flood) {
    pen.clear()
    cs = candidates(false)
    warn = true
  }
  if (cs.length === 0) return []

  const ref = referenceRoute(G, origin, dest, preds, rainMmH)
  const refEdges = ref?.edges ?? []
  const refEta = ref?.scored.eta_s ?? 0

  const scoredList = cs.map((edges) => ({
    edges,
    route: scoreEdges(G, edges, preds, rainMmH),
  }))
  scoredList.sort((a, b) => a.route.eta_s - b.route.eta_s)

  const bestEta = scoredList[0].route.eta_s

  return scoredList.map(({ edges, route }, idx) => {
    const mine = new Set(edges.map((e) => e.segment_id))
    route.extra_time_s = Number((route.eta_s - bestEta).toFixed(1))

    const why: string[] = []
    if (idx === 0) {
      why.push(`Fastest predicted ETA (${(route.eta_s / 60).toFixed(1)} min)`)
    } else {
      why.push(`${(route.extra_time_s / 60).toFixed(1)} min slower than fastest, different roads`)
    }

    const cong = refEdges.filter(
      (d) =>
        !mine.has(d.segment_id) &&
        effectiveSpeed(d, preds, rainMmH) < CONGESTED_RATIO * d.free_flow_kph * EMERGENCY_SPEED_FACTOR,
    )
    if (cong.length > 0) {
      const nm = cong.find((d) => d.name)?.name
      why.push(`Avoids ${cong.length} congested segments${nm ? ` on ${nm}` : ''}`)
    }

    const fl = refEdges.filter((d) => d.flood_prone && !mine.has(d.segment_id))
    if (flood && fl.length > 0) {
      const nm = fl.find((d) => d.name)?.name ?? 'a flood-prone segment'
      why.push(`Avoids flood-prone road ${nm} during rain ${rainMmH.toFixed(1)} mm/h`)
    }

    const gain = refEta - route.eta_s
    if (why.length < 3 && gain >= 30) {
      why.push(`${(gain / 60).toFixed(1)} min faster than shortest-distance route`)
    }

    if (warn) {
      route.reasons = ['WARNING: no route avoids flood-prone roads; this route crosses them', ...why.slice(0, 2)]
    } else {
      route.reasons = why.slice(0, 3)
    }

    return route
  })
}
