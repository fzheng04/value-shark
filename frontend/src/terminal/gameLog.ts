import type { PlayersState } from '../api/players'
import type { GameLog } from '../api/types'
import { readAtText } from '../gameTime'
import type { Selection } from '../selection'
import type { Entry, Line } from './commands'
import { defaultStats, statAverages, statRows, supportedStats } from './logStats'
import { runPlayer, searchPlayers } from './players'
import { runTeam, teamNames } from './teams'

type Request = { entry: Entry; load?: () => Promise<Line[]> }

export function gameLogCommand(raw: string, current: Selection, players: PlayersState): Request | null {
  const command = raw.trim()
  const match = /^(?:(.+?)\s+)??(log|avg)(?:\s+(.+))?$/i.exec(command)
  if (!match || command.startsWith('?')) return null
  const [, name, verb, args = ''] = match
  const tokens = args ? args.toUpperCase().split(/\s+/) : []
  const averagesOnly = verb.toUpperCase() === 'AVG'
  const amount = /^[+.-]?\d/.test(tokens[0] ?? '') && !supportedStats.includes(tokens[0])
    ? tokens.shift()! : '5'
  const stats = [...new Set(tokens)]
  const count = Number(amount)
  const say = (text: string, tone: Line['tone'] = 'm'): Request => ({ entry: { command, lines: [{ text, tone }] } })
  if (!averagesOnly && tokens.at(-1) === 'AVG') {
    return say('LOG lists games · for averages use <player> AVG 10 PTS or AVG 10 PTS on a player page', 'a')
  }
  if (!/^\d+$/.test(amount) || count < 1 || count > 2147483647) {
    return say(`use a positive whole number after ${verb.toUpperCase()}, e.g. ${verb.toUpperCase()} 10`, 'a')
  }
  const unknown = stats.find((stat) => !supportedStats.includes(stat))
  if (unknown) return say('unknown stat ' + unknown + ' · try ' + supportedStats.join(' '), 'a')
  let target = current
  if (name) {
    const result = runTeam(name, searchPlayers(name, players)) ?? runPlayer(name, players)
    if (result && !result.selection) return { entry: { ...result.entry, command } }
    target = result?.selection ?? null
  }
  if (!name && target?.kind !== 'realPlayer' && target?.kind !== 'realTeam') {
    if (averagesOnly) return say('select a player first, or type a name before AVG')
    return say('select a player or team first, or type a name before LOG')
  }
  if (target?.kind !== 'realTeam' && players.kind !== 'ready') {
    return players.kind === 'loading' ? say('players are still loading') : say('error · could not load players', 'a')
  }
  const team = target?.kind === 'realTeam' ? target.id : null
  const player = target?.kind === 'realPlayer' && players.kind === 'ready'
    ? players.roster.players.find((p) => p.id === target.id) : undefined
  if (!team && !player) return say('no matching player or team', 'a')
  if (team && (stats.length || averagesOnly)) return say('stat filters and AVG are for players only', 'a')
  const label = player ? player.name : teamNames[team!]
  const query = player ? 'playerId=' + player.id : 'team=' + team
  return {
    ...say('loading game log · ' + label),
    async load() {
      try {
        const response = await fetch('/api/log?' + query + '&count=' + count)
        if (!response.ok) throw new Error()
        return formatLog(await response.json(), label, player ? (stats.length ? stats : defaultStats) : [], count, averagesOnly)
      } catch {
        return [{ text: 'error · could not load game log for ' + label, tone: 'a' }]
      }
    },
  }
}

function formatLog(log: GameLog, label: string, stats: string[], count: number, averagesOnly: boolean): Line[] {
  if (!log.readAt) return [{ text: 'game logs are not loaded', tone: 'm' }]
  const lines: Line[] = [
    { text: label + ' · regular season · before today · ' + log.games.length + ' of ' + count + ' requested' },
    { text: (log.stale ? 'stale · ' : '') + 'read ' + readAtText(log.readAt), tone: log.stale ? 'a' : 'm' },
  ]
  if (!log.games.length) return [...lines, { text: 'no games found', tone: 'm' }]
  const tone = log.stale ? 'm' : undefined
  const average = 'avg · ' + log.games.length + (log.games.length === 1 ? ' game' : ' games')
  if (averagesOnly) {
    return [...lines, { text: average + ' · ' + statAverages(log.games, stats), tone }]
  }
  const rows = statRows(log.games, stats)
  lines.push({ tabular: true, text: 'date        team    opp   result   ' + rows[0], tone: 'm' })
  for (const [i, g] of log.games.entries()) {
    const matchup = g.team.padEnd(4) + (g.home ? ' vs ' : ' @  ') + g.opponent.padEnd(4)
    const score = (g.score > g.opponentScore ? 'W ' : 'L ') + String(g.score).padStart(3) + '-' + String(g.opponentScore).padStart(3)
    lines.push({ tabular: true, text: g.date + '  ' + matchup + '  ' + score + rows[i + 1], tone })
  }
  if (stats.length) {
    lines.push({ tabular: true, text: average.padEnd(35) + rows[rows.length - 1], tone })
  }
  return lines
}
