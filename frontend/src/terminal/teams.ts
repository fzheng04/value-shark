import type { Match, Result } from './commands'
import { ALIASES } from './events'

// ESPN codes match roster, news and schedule data even on off days.
export const teamNames: Record<string, string> = {
  ATL: 'Atlanta Hawks', BKN: 'Brooklyn Nets', BOS: 'Boston Celtics',
  CHA: 'Charlotte Hornets', CHI: 'Chicago Bulls', CLE: 'Cleveland Cavaliers',
  DAL: 'Dallas Mavericks', DEN: 'Denver Nuggets', DET: 'Detroit Pistons',
  GS: 'Golden State Warriors', HOU: 'Houston Rockets', IND: 'Indiana Pacers',
  LAC: 'Los Angeles Clippers', LAL: 'Los Angeles Lakers', MEM: 'Memphis Grizzlies',
  MIA: 'Miami Heat', MIL: 'Milwaukee Bucks', MIN: 'Minnesota Timberwolves',
  NO: 'New Orleans Pelicans', NY: 'New York Knicks', OKC: 'Oklahoma City Thunder',
  ORL: 'Orlando Magic', PHI: 'Philadelphia 76ers', PHX: 'Phoenix Suns',
  POR: 'Portland Trail Blazers', SA: 'San Antonio Spurs', SAC: 'Sacramento Kings',
  TOR: 'Toronto Raptors', UTAH: 'Utah Jazz', WSH: 'Washington Wizards',
}

const normalize = (raw: string) => raw.toLowerCase().replaceAll('.', '').trim().replace(/\s+/g, ' ')

const teams = Object.entries(teamNames).map(([ticker, name]) => ({
  ticker, detail: name, names: [ticker.toLowerCase(), name.toLowerCase(), ...(ALIASES[ticker] ?? [])],
}))

export function searchTeams(raw: string) {
  const q = normalize(raw)
  if (q.length < 2) return []
  const exact = teams.find((team) => team.names.includes(q))
  if (exact) return [exact]
  return teams.filter(({ names }) => names.some((name) => (' ' + name).includes(' ' + q)))
}

export function runTeam(raw: string, players: Match[]): Result | null {
  const command = raw.trim()
  const found = searchTeams(command)
  if (!found.length) return null
  const [team] = found
  const q = normalize(command)
  const name = team.detail.toLowerCase()
  const exact = team.names.includes(q) || name.startsWith(q + ' ') || name.endsWith(' ' + q)
  if (found.length === 1 && (exact || !players.length)) {
    return {
      entry: { command, lines: [{ text: 'opened ' + team.detail + ' on the main page' }] },
      selection: { kind: 'realTeam', id: team.ticker },
    }
  }
  return {
    entry: { command, lines: [
      { text: 'several matches. type one in full:' },
      ...[...found, ...players].map((m) => ({ text: m.ticker.padEnd(16) + m.detail })),
    ] },
  }
}
