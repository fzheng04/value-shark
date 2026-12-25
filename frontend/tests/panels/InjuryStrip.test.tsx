import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { InjuryState } from '../../src/api/injuries'
import type { RealInjuries, RealInjury } from '../../src/api/types'
import { SelectionContext } from '../../src/selection'
import { InjuryStrip } from '../../src/panels/InjuryStrip'

const luka: RealInjury = {
  playerId: 1,
  name: 'Luka Doncic',
  team: 'LAL',
  gameId: 3,
  status: 'Out',
  source: 'nba',
  reason: 'Injury/Illness - Right Quadriceps Contusion',
  bodyPart: 'Quadriceps',
  note: 'Ruled out',
  reportedAt: '2026-12-25T01:17:00Z',
  averageMinutes: 35.9,
  minutesGames: 25,
  minutesSeason: 2027,
}

const report: RealInjuries = {
  readAt: '2026-12-25T17:42:00Z', stale: false, scheduleLoaded: true, minimumMinutes: 24,
  nbaReportAt: '2026-12-25T19:30:00Z', teamsWithoutReport: [], injuries: [luka],
}

const render = (state: InjuryState) =>
  renderToStaticMarkup(
    <SelectionContext value={{ selection: null, select: () => {} }}>
      <InjuryStrip state={state} />
    </SelectionContext>,
  )

const ready = (changes: Partial<RealInjuries>) => render({ kind: 'ready', report: { ...report, ...changes } })

describe('injury strip', () => {
  it('shows status, name, team, body part, cutoff and read time', () => {
    const html = ready({})
    for (const text of ['st-out', '>out<', 'Luka Doncic', 'LAL · quadriceps', '24+ min a game', 'nba report dec 25 2:30 pm et']) {
      expect(html).toContain(text)
    }
    expect(html).not.toContain('stale')
  })

  it('labels an espn status and a missing report', () => {
    const html = ready({ nbaReportAt: null, injuries: [{ ...luka, source: 'espn' }] })
    expect(html).toContain('quadriceps · espn')
    expect(html).toContain('no nba report')
  })

  it('has loading, error, not loaded, empty and stale states', () => {
    expect(render({ kind: 'loading' })).toContain('loading injuries')
    expect(render({ kind: 'error' })).toContain('could not load injuries')
    expect(ready({ readAt: null, injuries: [] })).toContain('injuries are not loaded')
    expect(ready({ scheduleLoaded: false, injuries: [] })).toContain('schedule is not loaded')
    expect(ready({ injuries: [] })).toContain('none listed')
    expect(ready({ stale: true })).toContain('stale')
  })
})
