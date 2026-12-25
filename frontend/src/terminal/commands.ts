// Reads one terminal line against the sample data. The real terminal will ask the backend.
import type { SplitAnswer } from '../api/types'
import { average, gameOf, isTeam } from '../lookup'
import { INJURIES, NEWS, NEWS_READ_AT, PLAYERS, SAMPLE_ANSWER, SAMPLE_QUESTION, TEAMS } from '../mock/data'
import type { Selection } from '../selection'

export interface Line {
  text: string
  tone?: 'm' | 'a'
  /** An injury status shown as its letter after the text, followed by `after`. */
  status?: string
  after?: string
}

export interface Entry {
  command: string
  lines: Line[]
  answer?: SplitAnswer
}

export interface Result {
  entry: Entry
  selection?: Selection
}

export interface Match {
  ticker: string
  detail: string
}

/** Players by any part of their name, teams by the start of their code or name. */
export function search(raw: string): Match[] {
  const q = raw.trim().toLowerCase()
  if (!q) return []
  return [
    ...PLAYERS.filter((p) => p.name.toLowerCase().includes(q)).map((p) => ({
      ticker: p.ticker,
      detail: `${p.name} · ${p.position} · ${p.team}`,
    })),
    ...Object.values(TEAMS)
      .filter((t) => t.code.toLowerCase().startsWith(q) || t.name.toLowerCase().startsWith(q))
      .map((t) => ({ ticker: t.code, detail: `${t.name} · team` })),
  ].slice(0, 5)
}

export function run(raw: string): Result {
  const command = raw.trim()
  const say = (...lines: (string | Line)[]): Entry => ({
    command,
    lines: lines.map((l) => (typeof l === 'string' ? { text: l } : l)),
  })
  const readAt: Line = { text: `read ${NEWS_READ_AT}`, tone: 'm' }

  const bare = command.replace(/^\?\s*/, '').replace(/\?$/, '').trim()
  const [first, verb, extra] = bare.toUpperCase().split(/\s+/)
  const player = PLAYERS.find((p) => p.ticker === first)
  const team = isTeam(first) ? first : undefined

  if (bare.toLowerCase() === SAMPLE_QUESTION) {
    return {
      entry: {
        ...say(
          { text: 'scan.     28 games read', tone: 'm' },
          { text: `measure.  2 filters, ${SAMPLE_ANSWER.games.length} games match`, tone: 'm' },
        ),
        answer: SAMPLE_ANSWER,
      },
    }
  }
  if (first === 'HELP' && !verb) {
    // The command list is still to be written.
    return { entry: say({ text: 'no command list yet.', tone: 'm' }) }
  }
  if (team && verb === 'INJ' && !extra) {
    const listed = INJURIES.filter((i) => i.team === team).map((i): Line => ({
      text: i.player.padEnd(10),
      status: i.status,
      after: i.reason,
    }))
    return { entry: say(...(listed.length ? listed : [`nobody listed for ${team}`]), readAt) }
  }
  if (player && verb === 'LOG' && !extra) {
    const over = player.last10.filter((v) => v > player.line).length
    return {
      entry: say(
        `last 10, newest first   ${player.last10.join('  ')}`,
        `average ${average(player.last10).toFixed(1)} · ${over} of 10 over ${player.line}`,
      ),
    }
  }
  if (player && !verb) {
    return {
      selection: { kind: 'player', id: player.ticker },
      entry: say(`opened ${player.ticker} on the main page`),
    }
  }
  if (team && !verb) {
    const game = gameOf(team)
    return {
      selection: { kind: 'game', id: game.id },
      entry: say(`opened ${game.away} at ${game.home} on the main page`),
    }
  }
  const newsTeam = player?.team ?? team
  if (newsTeam && verb === 'NEWS' && !extra) {
    const stories = NEWS.filter((s) => s.team === newsTeam)
    return { entry: say(...stories.map((s) => s.age.padEnd(5) + s.headline), readAt) }
  }

  const matches = command.startsWith('?') ? [] : search(bare)
  if (matches.length === 1) {
    const found = run(matches[0].ticker)
    return { ...found, entry: { ...found.entry, command } }
  }
  if (matches.length) {
    return {
      entry: say(`${matches.length} matches. type one in full:`, ...matches.map((m) => m.ticker.padEnd(10) + m.detail)),
    }
  }
  if (command.startsWith('?') || bare.split(/\s+/).length > 3) {
    return { entry: say({ text: 'this mockup answers one sample question. the real terminal will send yours to the chatbot.', tone: 'm' }) }
  }
  return { entry: say({ text: `could not read “${command}”. try a player or team, then INJ, LOG or NEWS.`, tone: 'a' }) }
}
