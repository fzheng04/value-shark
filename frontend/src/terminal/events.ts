// The EVENT keyword: opens the page of one of today's real games.
import type { SlateState } from '../api/games'
import type { RealGame, RealSide } from '../api/types'
import { tipOf } from '../gameTime'
import type { Match, Result } from './commands'

/** What people type, where it is not part of ESPN's abbreviation or name. */
export const ALIASES: Record<string, string[]> = {
  CLE: ['cavs'],
  DAL: ['mavs'],
  GS: ['gsw'],
  LAC: ['la clippers'],
  LAL: ['la lakers'],
  MIN: ['wolves'],
  NO: ['nop'],
  NY: ['nyk'],
  PHI: ['sixers'],
  POR: ['blazers'],
  SA: ['sas'],
  UTAH: ['uta'],
  WSH: ['was'],
}

/** By abbreviation or alias in full, or by the start of any word of the name. */
const isSide = (side: RealSide, q: string) =>
  side.abbreviation.toLowerCase() === q
  || !!ALIASES[side.abbreviation]?.includes(q)
  || ` ${side.name.toLowerCase()}`.includes(` ${q}`)

/** The text after EVENT, or null when the line is not an EVENT command. */
function eventText(raw: string): string | null {
  const found = /^event(?:\s+(.*))?$/i.exec(raw.trim())
  return found ? (found[1] ?? '') : null
}

/** Games matching one team, or two in either order. */
function find(games: RealGame[], text: string): RealGame[] {
  if (!text) return games
  const [a, b, extra] = text.toLowerCase().split(/\s+(?:vs\.?|v\.?|at|@)(?:\s+|$)/).map((t) => t.trim())
  if (extra !== undefined) return []
  return games.filter((g) => {
    if (!b) return isSide(g.away, a) || isSide(g.home, a)
    return (isSide(g.away, a) && isSide(g.home, b)) || (isSide(g.home, a) && isSide(g.away, b))
  })
}

const matchOf = (g: RealGame): Match => ({
  ticker: `EVENT ${g.away.abbreviation} vs ${g.home.abbreviation}`,
  detail: `${g.away.name} at ${g.home.name} · ${tipOf(g)} et`,
})

/** Games to offer while an EVENT command is being typed. null for any other line. */
export function searchEvents(raw: string, today: SlateState): Match[] | null {
  const text = eventText(raw)
  if (text === null) return null
  return today.kind === 'ready' ? find(today.slate.games, text).map(matchOf) : []
}

/** Runs an EVENT command. null for any other line. */
export function runEvent(raw: string, today: SlateState): Result | null {
  const command = raw.trim()
  const text = eventText(command)
  if (text === null) return null

  const say = (...lines: Result['entry']['lines']): Result => ({ entry: { command, lines } })
  if (today.kind === 'loading') return say({ text: 'games are still loading.', tone: 'm' })
  if (today.kind === 'error') return say({ text: 'error · could not load games.', tone: 'a' })
  const { readAt, games } = today.slate
  if (!readAt) return say({ text: "today's schedule is not loaded.", tone: 'm' })
  if (!games.length) return say({ text: 'no games today.', tone: 'm' })

  const found = find(games, text)
  if (text && found.length === 1) {
    const [game] = found
    return {
      ...say({ text: `opened ${game.away.abbreviation} at ${game.home.abbreviation} on the main page` }),
      selection: { kind: 'realGame', id: game.id },
    }
  }
  const listed = found.length ? found : games
  const heading = !text ? "today's games. type one in full:"
    : found.length ? `${found.length} matches. type one in full:`
    : `no game today matches “${text}”. today's games:`
  return say(
    { text: heading, tone: text && !found.length ? 'a' : undefined },
    ...listed.map(matchOf).map((m) => ({ text: m.ticker.padEnd(20) + m.detail })),
  )
}
