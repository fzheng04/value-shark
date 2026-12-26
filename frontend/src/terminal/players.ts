// A real player's name on its own opens that player's page.
import type { PlayersState } from '../api/players'
import type { RealPlayer } from '../api/types'
import { isTeam } from '../lookup'
import type { Match, Result } from './commands'

const LISTED = 10

/** Lowercase without accents or punctuation, so "jokic" finds Jokić and "oneale" finds O'Neale. */
const plain = (text: string) => text
  .normalize('NFD')
  .replace(/[\u0300-\u036f.'’]/g, '')
  .toLowerCase()
  .replace(/[-\s]+/g, ' ')
  .trim()

/** Players whose full name is the line, else those with a name word starting with each typed word. */
function find(players: RealPlayer[], raw: string): RealPlayer[] {
  const q = plain(raw)
  // Other commands and the sample data's team codes are not names.
  if (q.length < 2 || q === 'help' || q === 'clear' || q.startsWith('?') || isTeam(q.toUpperCase())) return []
  const exact = players.filter((p) => plain(p.name) === q || plain(`${p.name} ${p.team}`) === q)
  if (exact.length) return exact
  const typed = q.split(' ')
  return players.filter((p) => {
    const words = plain(p.name).split(' ')
    return typed.every((t) => words.some((w) => w.startsWith(t)))
  })
}

const matchOf = (p: RealPlayer, _: number, all: RealPlayer[]): Match => ({
  // Two players with one name need the team to tell them apart.
  ticker: all.some((o) => o.id !== p.id && o.name === p.name) ? `${p.name} ${p.team}` : p.name,
  detail: [p.position, p.team].filter(Boolean).join(' · '),
})

/** Players to offer while a name is being typed. */
export function searchPlayers(raw: string, players: PlayersState): Match[] {
  return players.kind === 'ready' ? find(players.roster.players, raw).slice(0, 5).map(matchOf) : []
}

/** Opens or lists the players a line names. null when it names none. */
export function runPlayer(raw: string, players: PlayersState): Result | null {
  if (players.kind !== 'ready') return null
  const command = raw.trim()
  const found = find(players.roster.players, command)
  if (!found.length) return null
  if (found.length === 1) {
    return {
      entry: { command, lines: [{ text: `opened ${found[0].name} on the main page` }] },
      selection: { kind: 'realPlayer', id: found[0].id },
    }
  }
  const listed = found.map(matchOf).slice(0, LISTED)
  return {
    entry: {
      command,
      lines: [
        { text: `${found.length} players match. type one in full:` },
        ...listed.map((m) => ({ text: m.ticker.padEnd(26) + m.detail })),
        ...(found.length > LISTED ? [{ text: `and ${found.length - LISTED} more`, tone: 'm' as const }] : []),
      ],
    },
  }
}
