import type { Entry, Match } from './commands'
import { defaultStats, supportedStats } from './logStats'

const topics = {
  EVENT: {
    detail: 'games today',
    lines: [
      "EVENT                      list today's games",
      'EVENT <team>               open the game for one team',
      'EVENT <team> vs <team>     open a matchup in either order',
      'use a team code, city or nickname · vs, v, at and @ all work',
    ],
  },
  LOG: {
    detail: 'game logs · VS <team> · HOME or AWAY',
    lines: [
      '<player> LOG               last 5 appearances',
      '<team> LOG 10              last 10 team results',
      '<team> LOG 10 AWAY         last 10 away games',
      '<team> LOG 5 VS <team>     last 5 games against that opponent',
      'append HOME or AWAY to player or team logs · count applies after filtering',
      'LOG 10                     use the open player or team',
      '<player> LOG 10 PTS AST    show only points and assists',
      'regular season before today · this season and last · newest first',
      'use a positive game count · HELP STATS lists player filters',
    ],
  },
  AVG: {
    detail: 'player averages · VS <team> · HOME or AWAY',
    lines: [
      '<player> AVG               default stats over the last 5 appearances',
      '<player> AVG 10 PTS AST    average points and assists over the last 10',
      '<player> AVG 10 PTS HOME   average points in the last 10 home appearances',
      'append HOME or AWAY to filter by venue',
      '<player> AVG 5 PTS VS <team> HOME   home games against that opponent',
      'AVG PRA                    last 5 on the open player page',
      'regular season before today · shows games counted · HELP STATS lists filters',
    ],
  },
  HIT: {
    detail: 'player hit rate · VS <team> · HOME or AWAY',
    lines: [
      '<player> HIT 10 PTS > 24.5   share of the last 10 appearances above 24.5 points',
      '<player> HIT 10 PTS > 24.5 AWAY   last 10 away appearances',
      'append HOME or AWAY to filter by venue',
      '<player> HIT 5 PTS > 24.5 VS <team>   against that opponent',
      'HIT PRA >= 30                last 5 on the open player page',
      'HIT FG% < 50                 below 50% shooting',
      'use > < >= <= or = · ties miss with > or < · missing values excluded',
      'regular season before today · one stat from HELP STATS except FG, 3PT and FT',
    ],
  },
  STATS: {
    detail: 'player filters',
    lines: [
      '<player> LOG 10 PTS REB AST · one row per game',
      '<player> AVG 10 PTS REB AST · averages and game count',
      'default     ' + defaultStats.join(' '),
      'more        ' + supportedStats.filter((s) => !defaultStats.includes(s)).join(' '),
      'FG 3PT FT   makes/attempts · percentages use combined attempts',
      'PRA PR PA RA   combinations of points, rebounds and assists',
      'STOCKS      steals + blocks · DD double-double · TD triple-double',
      'TS% true shooting · EFG% effective field goal · AST/TO assists per turnover',
      '—           missing data or undefined ratio',
    ],
  },
  KEYS: {
    detail: 'shortcuts',
    lines: [
      '/          toggle terminal when the input is empty · esc closes',
      'H          return home outside text fields',
      'tab        fill the first or highlighted match',
      '↑          highlight a match · ← → move · ↓ return to input',
      'enter      run the highlighted match or typed command',
      '↑ ↓        recall earlier commands when no matches show',
      'resize     drag the top edge or focus it and press ↑ ↓',
    ],
  },
}

const topicList = Object.keys(topics).map((topic) => 'HELP ' + topic).join('  ·  ')

const menu = [
  '<player>             open a player by name or partial name',
  '<team>               open a team by code, city or nickname',
  "EVENT                list today's games · EVENT <team> opens one",
  '<player> LOG         last 5 appearances · <team> LOG 10 for team results',
  '<player> LOG 10 PTS  points by game',
  '<player> AVG 10 PTS  average points and game count',
  'CLEAR                clear output and keep command history',
  '<player> HIT 10 PTS > 24.5   hit rate and games counted',
  'VS <team>            filter LOG, AVG or HIT by opponent · before HOME or AWAY',
  'HOME or AWAY         add at the end of LOG, AVG or HIT to filter by venue',
  topicList,
]

const normalize = (text: string) => text.trim().toUpperCase().replace(/\s+/g, ' ')

export function searchHelp(raw: string): Match[] | null {
  const q = normalize(raw)
  if (!/^HELP(?: |$)/.test(q)) return null
  return Object.entries(topics)
    .map(([topic, { detail }]) => ({ ticker: 'HELP ' + topic, detail }))
    .filter(({ ticker }) => ticker.startsWith(q))
}

export function runHelp(raw: string): Entry | null {
  const command = raw.trim()
  const match = /^HELP(?: (.+))?$/.exec(normalize(command))
  if (!match) return null
  const topic = match[1]
  if (topic && !Object.hasOwn(topics, topic)) {
    return { command, lines: [{ text: 'unknown help topic · ' + topicList, tone: 'a' }] }
  }
  const lines = topic ? topics[topic as keyof typeof topics].lines : menu
  return { command, lines: lines.map((text) => ({ text })) }
}
