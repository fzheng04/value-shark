import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { SlateState } from '../../src/api/games'
import type { Leader, Leaders, RealGame } from '../../src/api/types'
import { TopPlayers } from '../../src/panels/TopPlayers'
import { SelectionContext } from '../../src/selection'

const game: RealGame = {
  id: 1,
  startTime: '2026-12-26T03:30:00Z',
  timeConfirmed: true,
  status: 'STATUS_SCHEDULED',
  away: { abbreviation: 'DEN', name: 'Denver Nuggets', record: null },
  home: { abbreviation: 'GS', name: 'Golden State Warriors', record: null },
}

const slate: SlateState = { kind: 'ready', slate: { date: '2026-12-25', readAt: '2026-12-25T15:00:00Z', stale: false, games: [game] } }

const waiting: Leader = {
  playerId: 1, name: 'Nikola Jokic', team: 'DEN', gameId: 1, state: 'pre', detail: null,
  pra: 52.4, points: 28.1, rebounds: 13.2, assists: 11.1, games: 27, lastSeason: false, status: 'Questionable',
}

const playing: Leader = {
  ...waiting, playerId: 2, name: 'Jaden McDaniels', team: 'MIN', gameId: 4, state: 'in', detail: '4:12 - 3rd',
  pra: 31, points: 24, rebounds: 4, assists: 3, games: null, status: null,
}

const leaders: Leaders = {
  sport: 'nba', readAt: '2026-12-26T02:00:00Z', stale: false, averagesLoaded: true,
  players: [waiting, playing], missingGames: [],
}

const render = (held: Leaders | null, lost = false) =>
  renderToStaticMarkup(
    <SelectionContext value={{ selection: null, select: () => {} }}>
      <TopPlayers state={slate} live={{ scores: null, box: null, leaders: held, lost }} />
    </SelectionContext>,
  )

describe('top players', () => {
  // Pregame averages are distinguishable from in-game performances.
  it('marks who is yet to play and who is playing', () => {
    const html = render(leaders)
    for (const text of ['52.4', 'DEN · 10:30 pm · avg 27 g', 'title="questionable"', 'MIN · 4:12 - 3rd', '>31<', '24 p']) {
      expect(html).toContain(text)
    }
    expect(html).not.toContain('stale')
  })

  // A pending leaderboard, a failed load and an empty ranking have distinct messages.
  it('has loading, error and empty states', () => {
    expect(render(null)).toContain('loading players')
    expect(render(null, true)).toContain('could not load players')
    expect(render({ ...leaders, readAt: null, players: [] })).toContain('could not read scores')
    expect(render({ ...leaders, players: [] })).toContain('no players to show')
    expect(render({ ...leaders, averagesLoaded: false })).toContain('season averages are not loaded')
    expect(render({ ...leaders, missingGames: [1] })).toContain('no box score for DEN @ GS')
  })

  // Stale rankings are flagged for both source delays and interrupted updates.
  it('says stale when the source or our backend stops updating', () => {
    expect(render({ ...leaders, stale: true })).toContain('stale')
    expect(render(leaders, true)).toContain('stale')
  })
})
