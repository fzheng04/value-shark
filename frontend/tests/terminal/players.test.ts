import { describe, expect, it, vi } from 'vitest'
import { gameLogCommand } from '../../src/terminal/gameLog'
import type { PlayersState } from '../../src/api/players'
import type { RealPlayer } from '../../src/api/types'
import { runPlayer, searchPlayers } from '../../src/terminal/players'

const player = (id: number, name: string, team = 'DEN'): RealPlayer => ({
  id, name, team, position: 'G', jersey: null, status: null, reason: null, reportDate: null,
  season: null, games: null, points: null, rebounds: null, assists: null, pra: null,
})

const players: PlayersState = {
  kind: 'ready',
  roster: {
    readAt: null,
    stale: false,
    players: [
      player(1, 'Nikola Jokić'), player(2, 'Karl-Anthony Towns', 'NY'), player(3, "Royce O'Neale", 'PHX'),
      player(4, 'LeBron James', 'PHI'), player(5, 'James Harden', 'CLE'),
      player(6, 'Jalen Green', 'PHX'), player(7, 'Jalen Green', 'HOU'),
    ],
  },
}

const opened = (line: string) => {
  const selection = runPlayer(line, players)?.selection
  return selection?.kind === 'realPlayer' ? selection.id : null
}

describe('player names in the terminal', () => {
  // A unique name fragment selects a player regardless of case.
  it('opens a player from part of a name, in any case', () => {
    expect(opened('JOK')).toBe(1)
    expect(opened('lebron james')).toBe(4)
    expect(opened('har jam')).toBe(5)
  })

  // Player lookup tolerates missing accents and punctuation.
  it('does not need accents or punctuation', () => {
    expect(opened('jokic')).toBe(1)
    expect(opened('karl anthony towns')).toBe(2)
    expect(opened('oneale')).toBe(3)
  })

  // Ambiguous names show choices without selecting a player.
  it('lists several matches without opening one', () => {
    const result = runPlayer('james', players)
    expect(result?.selection).toBeUndefined()
    expect(result?.entry.lines).toHaveLength(3)
  })

  // Team labels distinguish players who share a name.
  it('tells two players with one name apart by team', () => {
    expect(searchPlayers('jalen green', players).map((m) => m.ticker)).toEqual(['Jalen Green PHX', 'Jalen Green HOU'])
    expect(opened('Jalen Green HOU')).toBe(7)
  })

  // Unrelated input passes through to other command handlers.
  it('leaves other lines to the other commands', () => {
    for (const line of ['help', 'clear', 'zzz', 'j', '? jokic', 'jokic inj']) {
      expect(runPlayer(line, players)).toBeNull()
    }
    expect(runPlayer('jokic', { kind: 'loading' })).toBeNull()
  })
})

describe('game log venue and opponent filters', () => {
  // Each command sends the venue separately from stats, thresholds and the requested count.
  it.each([
    ['jokic LOG 10 PTS home', 'playerId=1&count=10&venue=HOME'],
    ['jokic AVG AST AWAY', 'playerId=1&count=5&venue=AWAY'],
    ['jokic HIT 12 PRA > 30 HOME', 'playerId=1&count=12&venue=HOME'],
    ['DEN LOG AWAY', 'team=DEN&count=5&venue=AWAY'],
    ['jokic LOG 5 PTS vs Boston Celtics HOME', 'playerId=1&count=5&opponent=BOS&venue=HOME'],
    ['jokic AVG AST VS Celtics', 'playerId=1&count=5&opponent=BOS'],
    ['jokic HIT PRA >= 30 VS NYK AWAY', 'playerId=1&count=5&opponent=NY&venue=AWAY'],
    ['DEN LOG VS BOS', 'team=DEN&count=5&opponent=BOS'],
    ['jokic LOG 3', 'playerId=1&count=3'],
  ])('requests the expected games for %s', async (command, query) => {
    const fetchLog = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ readAt: null, games: [] }))
    try {
      await gameLogCommand(command, null, players)?.load?.()
      expect(fetchLog).toHaveBeenCalledWith('/api/log?' + query)
    } finally {
      fetchLog.mockRestore()
    }
  })

  // Missing, unknown or ambiguous opponents must never trigger an unfiltered query.
  it.each(['VS', 'VS XYZ', 'VS Los Angeles', 'VS BOS VS NY'])('rejects %s', (suffix) => {
    const request = gameLogCommand('DEN LOG ' + suffix, null, players)
    expect(request?.load).toBeUndefined()
    expect(request?.entry.lines[0].tone).toBe('a')
  })

  // A misplaced or repeated venue must fail before fetching data.
  it.each(['LOG HOME AWAY', 'AVG HOME PTS', 'HIT PTS > 10 AWAY AWAY'])('rejects %s', (command) => {
    const request = gameLogCommand(command, null, players)
    expect(request?.load).toBeUndefined()
    expect(request?.entry.lines[0].text).toContain('HOME or AWAY')
  })
})
