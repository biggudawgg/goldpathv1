import { afterEach, describe, expect, it, vi } from 'vitest'
import { WeatherStore } from './weather.ts'

const metNo = {
  properties: { timeseries: [
    { time: '2026-12-13T10:00:00Z', data: { instant: { details: { air_temperature: 29.5 } }, next_1_hours: { details: { precipitation_amount: 1.2 } } } },
    { time: '2026-12-13T11:00:00Z', data: { instant: { details: { air_temperature: 28.7 } }, next_1_hours: { details: { precipitation_amount: 0 } } } },
  ] },
}

afterEach(() => vi.unstubAllGlobals())

describe('WeatherStore', () => {
  it('falls back to MET Norway when Open-Meteo refuses, and to mock only when both fail', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: URL | string) =>
      String(url).includes('open-meteo') ? new Response('', { status: 429 }) : Response.json(metNo)))
    const w = new WeatherStore()
    await w.ensureFresh()
    expect(w.getCurrent()).toMatchObject({ source: 'met.no', rain_mm_h: 1.2, temperature_c: 29.5 })
    expect(w.getStatus()).toMatchObject({ mode: 'live', last_error: null })

    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })))
    const down = new WeatherStore()
    await down.ensureFresh()
    expect(down.getCurrent().source).toBe('mock')
    expect(down.getStatus().last_error).toBe('Open-Meteo HTTP 503; MET Norway HTTP 503')
  })
})
