import { describe, expect, it } from 'vitest'
import type { SlateState } from '../../src/api/games'
import type { RealGame } from '../../src/api/types'
import { runEvent, searchEvents } from '../../src/terminal/events'

const game = (id: number, away: [string, string], home: [string, string]): RealGame => ({
  id,
  startTime: '2026-12-26T03:30:00Z',
  timeConfirmed: true,
  status: 'STATUS_SCHEDULED',
  away: { abbreviation: away[0], name: away[1], record: null },
  home: { abbreviation: home[0], name: home[1], record: null },
})

const games = [
  game(1, ['DEN', 'Denver Nuggets'], ['GS', 'Golden State Warriors']),
  game(2, ['PHI', 'Philadelphia 76ers'], ['LAL', 'Los Angeles Lakers']),
  game(3, ['LAC', 'LA Clippers'], ['SA', 'San Antonio Spurs']),
]

const slate = (list = games, readAt: string | null = '2026-12-25T15:00:00Z'): SlateState =>
  ({ kind: 'ready', slate: { date: '2026-12-25', readAt, stale: false, games: list } })

const opened = (line: string) => {
  const selection = runEvent(line, slate())?.selection
  return selection?.kind === 'realGame' ? selection.id : null
}

const said = (line: string, today: SlateState) => runEvent(line, today)?.entry.lines.map((l) => l.text) ?? []

describe('the EVENT command', () => {
  // Team order and capitalization do not affect matchup lookup.
  it('opens a game from two teams in either order, in any case', () => {
    expect(opened('event nuggets vs warriors')).toBe(1)
    expect(opened('EVENT Warriors VS. Nuggets')).toBe(1)
    expect(opened('event den at golden state')).toBe(1)
    expect(opened('event den @ gs')).toBe(1)
  })

  // A single team or abbreviation can identify a game.
  it('opens a game from one team, or a short form', () => {
    expect(opened('event lakers')).toBe(2)
    expect(opened('event sixers')).toBe(2)
    expect(opened('event gsw v den')).toBe(1)
    expect(opened('event sas')).toBe(3)
  })

  // An empty or unmatched EVENT request falls back to today's slate.
  it("lists today's games when nothing or no game matches", () => {
    for (const line of ['event', 'event celtics', 'event nuggets vs lakers']) {
      const result = runEvent(line, slate())
      expect(result?.selection).toBeUndefined()
      expect(result?.entry.lines).toHaveLength(1 + games.length)
    }
  })

  // Ambiguous team names offer choices without changing the selection.
  it('lists several matches without opening one', () => {
    const lines = said('event l', slate())
    expect(runEvent('event l', slate())?.selection).toBeUndefined()
    expect(lines[0]).toBe('2 matches. type one in full:')
    expect(lines).toHaveLength(3)
  })

  // The terminal explains why a game cannot be opened.
  it('says why there is nothing to open', () => {
    expect(said('event den', { kind: 'loading' })).toEqual(['games are still loading.'])
    expect(said('event den', { kind: 'error' })).toEqual(['error · could not load games.'])
    expect(said('event den', slate(games, null))).toEqual(["today's schedule is not loaded."])
    expect(said('event den', slate([]))).toEqual(['no games today.'])
  })

  // Suggested EVENT commands resolve to the games they describe.
  it('offers games while typing, as commands that open them', () => {
    const offered = searchEvents('event warr', slate())
    expect(offered?.map((m) => m.ticker)).toEqual(['EVENT DEN vs GS'])
    expect(opened(offered![0].ticker)).toBe(1)
  })

  // The event parser ignores unrelated commands.
  it('leaves other lines alone', () => {
    for (const line of ['events', 'jokic', 'help']) {
      expect(runEvent(line, slate())).toBeNull()
      expect(searchEvents(line, slate())).toBeNull()
    }
  })
})
