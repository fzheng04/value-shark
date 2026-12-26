// @vitest-environment jsdom
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { useDailyRefresh } from '../src/api/useDailyRefresh'
import { useTodaysGames } from '../src/api/games'
import { useTodaysInjuries } from '../src/api/injuries'
import { useNews } from '../src/api/news'
import { usePlayers } from '../src/api/players'

function Dashboard() {
  const key = useDailyRefresh()
  useTodaysGames(key)
  useTodaysInjuries(key)
  useNews(key)
  usePlayers(key)
  return null
}

function openAt(utc: string) {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(utc))
  const requests = vi.fn<typeof fetch>(() => new Promise<Response>(() => {}))
  vi.stubGlobal('fetch', requests)
  const root = createRoot(document.createElement('div'))
  flushSync(() => root.render(<Dashboard />))
  requests.mockClear()
  return { root, requests }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

// All daily panels refresh at Eastern midnight and stop retrying after the ingest window.
it.each(['2026-12-27T04:59:59Z', '2026-07-04T03:59:59Z'])('refreshes at Eastern midnight after %s', (utc) => {
  const { root, requests } = openAt(utc)
  try {
    flushSync(() => vi.advanceTimersByTime(1000))
    expect(requests.mock.calls.map(call => call[0])).toEqual(['/api/games', '/api/injuries', '/api/news', '/api/players'])
    // Pick up data committed after midnight, then stop once the job timeout has passed.
    flushSync(() => vi.advanceTimersByTime(60_000))
    expect(requests).toHaveBeenCalledTimes(8)
    flushSync(() => vi.advanceTimersByTime(10 * 60_000))
    requests.mockClear()
    flushSync(() => vi.advanceTimersByTime(60_000))
    expect(requests).not.toHaveBeenCalled()
  } finally {
    root.unmount()
  }
})

// A sleeping tab catches up once even if both wake events fire.
it('catches a day change when a sleeping tab becomes visible', () => {
  const { root, requests } = openAt('2026-12-27T04:30:00Z')
  try {
    vi.setSystemTime(new Date('2026-12-27T12:00:00Z'))
    flushSync(() => document.dispatchEvent(new Event('visibilitychange')))
    expect(requests).toHaveBeenCalledTimes(4)
    flushSync(() => window.dispatchEvent(new Event('pageshow')))
    expect(requests).toHaveBeenCalledTimes(4)
  } finally {
    root.unmount()
  }
})
