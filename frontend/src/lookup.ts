import type { Game, Player, TeamCode } from './api/types'
import { GAMES, INJURIES, PLAYERS, TEAMS } from './mock/data'

export const isTeam = (code: string): code is TeamCode => Object.hasOwn(TEAMS, code)

export function gameOf(team: TeamCode): Game {
  const game = GAMES.find((g) => g.away === team || g.home === team)
  if (!game) throw new Error(`no game for ${team}`)
  return game
}

export const inGame = (game: Game) => (x: { team: TeamCode }) => x.team === game.away || x.team === game.home

export const pra = (p: Player) => p.points + p.rebounds + p.assists

export const PLAYERS_BY_PRA = [...PLAYERS].sort((a, b) => pra(b) - pra(a))

export const injuryOf = (p: Player) => INJURIES.find((i) => i.player === p.ticker)

export const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length

/** One decimal place with a true minus sign. */
export const signed = (v: number) => (v < 0 ? '−' : '') + Math.abs(v).toFixed(1)
