import { describe, expect, it } from 'vitest'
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
