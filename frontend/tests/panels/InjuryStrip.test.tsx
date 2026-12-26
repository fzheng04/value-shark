import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { InjuryState } from '../../src/api/injuries'
import type { RealInjuries, RealInjury } from '../../src/api/types'
import { SelectionContext } from '../../src/selection'
import { RealGamePanel } from '../../src/panels/RealGamePanel'
import { InjuryStrip } from '../../src/panels/InjuryStrip'

const luka: RealInjury = {
  playerId: 1,
  name: 'Luka Doncic',
  team: 'LAL',
  gameId: 3,
  status: 'Out',
  carriedFrom: null,
  reason: 'Injury/Illness - Right Quadriceps Contusion',
  bodyPart: 'Quadriceps',
  note: 'Ruled out',
  reportedAt: '2026-12-25T01:17:00Z',
  averageMinutes: 35.9,
  minutesGames: 25,
  minutesSeason: 2027,
}

const report: RealInjuries = {
  readAt: '2026-12-25T17:42:00Z', stale: false, scheduleLoaded: true, nbaReportAt: '2026-12-25T19:30:00Z', teamNotes: [], injuries: [luka],
}

const render = (state: InjuryState) =>
  renderToStaticMarkup(
    <SelectionContext value={{ selection: null, select: () => {} }}>
      <InjuryStrip state={state} games={[]} />
    </SelectionContext>,
  )

const ready = (changes: Partial<RealInjuries>) => render({ kind: 'ready', report: { ...report, ...changes } })

describe('injury strip', () => {
  // Each injury includes player and team context, status, body part and freshness.
  it('shows status, name, team, body part and read time', () => {
    const html = ready({})
    for (const text of ['st-out', 'title="out">O<', 'Luka Doncic', 'LAL · quadriceps', 'updated 2:30 pm et']) {
      expect(html).toContain(text)
    }
    expect(html).not.toContain('stale')
  })

  // Carried statuses retain their date when today's report is missing.
  it('dates a carried status and falls back to the read time with no report today', () => {
    const html = ready({ nbaReportAt: null, injuries: [{ ...luka, carriedFrom: '2026-12-23' }] })
    expect(html).toContain('quadriceps · nba dec 23')
    expect(html).toContain('updated 12:42 pm et')
  })

  // Loading, failure, missing data, an empty list and stale data remain distinguishable.
  it('has loading, error, not loaded, empty and stale states', () => {
    expect(render({ kind: 'loading' })).toContain('loading injuries')
    expect(render({ kind: 'error' })).toContain('could not load injuries')
    expect(ready({ readAt: null, injuries: [] })).toContain('injuries are not loaded')
    expect(ready({ scheduleLoaded: false, injuries: [] })).toContain('schedule is not loaded')
    expect(ready({ injuries: [] })).toContain('none listed')
    expect(ready({ stale: true })).toContain('stale')
  })
})

// The event keeps each team's players and filing warnings together, even with an empty roster of injuries.
it('groups event injuries by team in matchup order', () => {
  const game = {
    id: luka.gameId, startTime: report.readAt!, timeConfirmed: true, status: 'STATUS_SCHEDULED',
    away: { abbreviation: 'LAL', name: 'Los Angeles Lakers', record: null },
    home: { abbreviation: 'NY', name: 'New York Knicks', record: null },
  }
  const html = renderToStaticMarkup(
    <SelectionContext value={{ selection: null, select: () => {} }}>
      <RealGamePanel game={game} live={{ scores: null, box: null, leaders: null, lost: false }}
        news={{ kind: 'loading' }} injuries={{ kind: 'ready', report: {
          ...report, teamNotes: [{ team: 'NY', filed: false, carriedFrom: null, unmatched: 0 }],
        } }} />
    </SelectionContext>,
  )
  const [, away, home] = html.split('<h3>injuries · ')
  expect(away).toContain('Los Angeles Lakers')
  expect(away).toContain(luka.name)
  expect(away).not.toContain('no nba report yet')
  expect(home).toContain('New York Knicks')
  expect(home).toContain('no nba report yet')
  expect(home).not.toContain(luka.name)
})
