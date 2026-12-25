// Shapes the UI reads. No backend DTOs exist yet, so these follow the design's sample data.

export type TeamCode = 'FOG' | 'GRV' | 'SUM' | 'HBR' | 'PIN' | 'MSA' | 'RDG' | 'TDE' | 'DLT' | 'QRY'

/** One SVG path of a placeholder picture or logo. */
export interface Shape {
  d: string
  f: string
  s: string
  w: number
  t: string
}

export interface Team {
  code: TeamCode
  name: string
  record: string
}

export interface Game {
  id: string
  tip: string
  away: TeamCode
  home: TeamCode
  favorite: TeamCode
  spread: number
  spreadOpen: number
  total: number
  totalOpen: number
  oddsAge: string
  stale: boolean
}

export type InjuryStatus = 'out' | 'questionable'

export interface Injury {
  player: string
  team: TeamCode
  reason: string
  status: InjuryStatus
}

export interface Player {
  ticker: string
  name: string
  position: string
  team: TeamCode
  look: number
  points: number
  rebounds: number
  assists: number
  line: number
  /** Points in the last 10 games, newest first. */
  last10: number[]
}

export interface Story {
  id: string
  team: TeamCode
  age: string
  author: string
  picture: Shape[]
  alt: string
  headline: string
  summary: string
  body: string[]
}

export interface SplitGame {
  date: string
  opponent: TeamCode
  points: number
}

export interface SplitAnswer {
  average: number
  comparison: number
  comparisonGames: number
  line: number
  filters: string[]
  games: SplitGame[]
}
