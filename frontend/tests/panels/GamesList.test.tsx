import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { SlateState } from '../../src/api/games'
import type { RealGame, RealSlate } from '../../src/api/types'
import { readAtText, tipOf } from '../../src/gameTime'
import { SelectionContext } from '../../src/selection'
import { GamesList } from '../../src/panels/GamesList'

// From ingest/tests/fixtures/scoreboard_20261225.json
const game: RealGame = {
  id: 1,
  startTime: '2026-12-25T17:00:00Z',
  timeConfirmed: true,
  status: 'STATUS_SCHEDULED',
  away: { abbreviation: 'SA', name: 'San Antonio Spurs', record: '26-6' },
  home: { abbreviation: 'NY', name: 'New York Knicks', record: null },
}

const slate: RealSlate = { date: '2026-12-25', readAt: '2026-12-25T15:00:00Z', stale: false, games: [game] }

const render = (state: SlateState) =>
  renderToStaticMarkup(
    <SelectionContext value={{ selection: null, select: () => {} }}>
      <GamesList state={state} live={{ scores: null, box: null, leaders: null, lost: false }} />
    </SelectionContext>,
  )

const ready = (changes: Partial<RealSlate>) => render({ kind: 'ready', slate: { ...slate, ...changes } })

describe('games list', () => {
  // Fresh rows show team details and Eastern tip times without a freshness warning.
  it('shows abbreviations, records, logos and eastern tip, with no read time while fresh', () => {
    const html = ready({})
    for (const text of ['SA', 'NY', '26-6', '—', '12:00 pm', 'sa.png', 'ny.png']) {
      expect(html).toContain(text)
    }
    expect(html).not.toContain('San Antonio')
    expect(html).not.toContain('stale')
    expect(html).not.toContain('read dec 25')
  })

  // The slate distinguishes loading, failure, missing, empty and stale schedules.
  it('has loading, error, not loaded, empty and stale states', () => {
    expect(render({ kind: 'loading' })).toContain('loading games')
    expect(render({ kind: 'error' })).toContain('could not load games')
    expect(ready({ readAt: null, games: [] })).toContain('not loaded')
    expect(ready({ games: [] })).toContain('no games today')
    expect(ready({ stale: true })).toContain('stale')
    expect(ready({ stale: true })).toContain('read dec 25 10:00 am et')
  })
})

describe('tip and read times', () => {
  // Unconfirmed and postponed games show distinct labels in place of tip times.
  it('says why there is no tip time', () => {
    expect(tipOf({ ...game, timeConfirmed: false })).toBe('tbd')
    expect(tipOf({ ...game, status: 'STATUS_POSTPONED' })).toBe('ppd')
  })

  // The displayed read time follows Eastern time across the UTC date boundary.
  it('uses the eastern date', () => {
    expect(readAtText('2026-12-26T03:00:00Z')).toBe('dec 25 10:00 pm et')
  })
})
