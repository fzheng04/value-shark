import type { GameLog } from '../api/types'

type Game = GameLog['games'][number]
type Field = { [K in keyof Game]: Game[K] extends number | null ? K : never }[keyof Game]
type Value = (game: Game) => number | null
type Column = { value?: Value; game: (g: Game) => string; summary: (games: Game[]) => string }

function sum(values: (number | null)[]): number | null {
  let total = 0
  for (const value of values) {
    if (value == null) return null
    total += value
  }
  return total
}

const total = (...keys: Field[]): Value => (g) => sum(keys.map((key) => g[key]))

function average(value: Value, signed = false): Column {
  const display = (n: number | null, avg = false) => {
    if (n == null) return '—'
    return (signed && n > 0 ? '+' : '') + (avg ? n.toFixed(1) : String(n))
  }
  return {
    value,
    game: (g) => display(value(g)),
    summary: (games) => {
      const result = sum(games.map(value))
      return display(result === null ? null : result / games.length, true)
    },
  }
}

function shooting(made: Field, attempted: Field): Column {
  const a = average(total(made))
  const b = average(total(attempted))
  return {
    game: (g) => a.game(g) + '/' + b.game(g),
    summary: (games) => a.summary(games) + '/' + b.summary(games),
  }
}

// Pool attempts so low-volume games do not carry disproportionate weight.
function ratio(top: Value, bottom: Value, percent = true): Column {
  const calculate = (games: Game[]) => {
    const n = sum(games.map(top))
    const d = sum(games.map(bottom))
    return n === null || !d ? null : (percent ? 100 * n : n) / d
  }
  const display = (games: Game[]) => {
    const value = calculate(games)
    if (value === null) return '—'
    return percent ? value.toFixed(1) + '%' : value.toFixed(2)
  }
  return { value: (g) => calculate([g]), game: (g) => display([g]), summary: display }
}

function milestone(required: number): Column {
  const achieved = (g: Game) => {
    const stats = [g.points, g.rebounds, g.assists, g.blocks, g.steals]
    if (stats.some((v) => v == null)) return null
    return Number(stats.filter((v) => v !== null && v >= 10).length >= required)
  }
  return average(achieved)
}

const fgm = total('fieldGoalsMade')
const fga = total('fieldGoalsAttempted')
const threes = total('threePointFieldGoalsMade')
const threeAttempts = total('threePointFieldGoalsAttempted')
const ftm = total('freeThrowsMade')
const fta = total('freeThrowsAttempted')

export const defaultStats = 'MIN PTS REB AST STL BLK TOV FG 3PT FT +/- PRA'.split(' ')

const columns: Record<string, Column> = {
  MIN: average(total('minutes')), PTS: average(total('points')), REB: average(total('rebounds')),
  AST: average(total('assists')), STL: average(total('steals')), BLK: average(total('blocks')),
  TOV: average(total('turnovers')), PF: average(total('fouls')), '+/-': average(total('plusMinus'), true),
  OREB: average(total('offensiveRebounds')), DREB: average(total('defensiveRebounds')),
  FG: shooting('fieldGoalsMade', 'fieldGoalsAttempted'),
  '3PT': shooting('threePointFieldGoalsMade', 'threePointFieldGoalsAttempted'),
  FT: shooting('freeThrowsMade', 'freeThrowsAttempted'),
  FGM: average(fgm), FGA: average(fga), '3PM': average(threes), '3PA': average(threeAttempts),
  FTM: average(ftm), FTA: average(fta),
  PRA: average(total('points', 'rebounds', 'assists')), PR: average(total('points', 'rebounds')),
  PA: average(total('points', 'assists')), RA: average(total('rebounds', 'assists')),
  STOCKS: average(total('steals', 'blocks')), DD: milestone(2), TD: milestone(3),
  'FG%': ratio(fgm, fga), '3P%': ratio(threes, threeAttempts), 'FT%': ratio(ftm, fta),
  'AST/TO': ratio(total('assists'), total('turnovers'), false),
  'TS%': ratio(total('points'), (g) => g.fieldGoalsAttempted == null || g.freeThrowsAttempted == null
    ? null : 2 * (g.fieldGoalsAttempted + 0.44 * g.freeThrowsAttempted)),
  'EFG%': ratio((g) => g.fieldGoalsMade == null || g.threePointFieldGoalsMade == null
    ? null : g.fieldGoalsMade + 0.5 * g.threePointFieldGoalsMade, fga),
}

export const supportedStats = Object.keys(columns)

export function statAverages(games: Game[], stats: string[]): string {
  return stats.map((stat) => stat + ' ' + columns[stat].summary(games)).join(' · ')
}

export function statRows(games: Game[], stats: string[]): string[] {
  const rows = Array<string>(games.length + 2).fill('')
  for (const stat of stats) {
    const column = columns[stat]
    const cells = [stat, ...games.map(column.game), column.summary(games)]
    const width = Math.max(...cells.map((cell) => cell.length))
    cells.forEach((cell, i) => { rows[i] += '  ' + cell.padStart(width) })
  }
  return rows
}

export function hitCondition(input: string) {
  const match = /^(\S+?)\s*(>=|<=|>|<|=)\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))$/.exec(input)
  if (!match) return null
  const [, stat, operator, line] = match
  const value = columns[stat]?.value
  const threshold = Number(line)
  if (!value || !Number.isFinite(threshold)) return null
  const matches = (n: number) => {
    switch (operator) {
      case '>': return n > threshold
      case '<': return n < threshold
      case '>=': return n >= threshold
      case '<=': return n <= threshold
      default: return n === threshold
    }
  }
  return (games: Game[]) => {
    const values = games.map(value).filter((n) => n != null)
    const hits = values.filter(matches).length
    const skipped = games.length - values.length
    const rate = values.length ? (100 * hits / values.length).toFixed(1) + '%' : '—'
    return `${stat} ${operator} ${line} · ${rate} · ${hits}/${values.length} games`
      + (skipped ? ` · ${skipped} missing or undefined` : '')
  }
}
