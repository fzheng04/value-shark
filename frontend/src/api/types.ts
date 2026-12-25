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

// Mirrors the backend's GamesDto. Real data, unlike the sample shapes above.

export interface RealSide {
  abbreviation: string
  name: string
  record: string | null
}

export interface RealGame {
  id: number
  startTime: string
  timeConfirmed: boolean
  status: string
  away: RealSide
  home: RealSide
}

export interface RealSlate {
  date: string
  /** null when this date's schedule was never read. */
  readAt: string | null
  stale: boolean
  games: RealGame[]
}

// Mirrors the backend's InjuriesDto.

export interface RealInjury {
  playerId: number
  name: string
  team: string
  gameId: number
  /** The source's own word, such as "Out" or "Probable". */
  status: string
  /** Whose status it is. */
  source: 'nba' | 'espn'
  /** The official report's reason. */
  reason: string | null
  bodyPart: string | null
  note: string | null
  reportedAt: string | null
  averageMinutes: number
  minutesGames: number
  /** End year of the season the average comes from. */
  minutesSeason: number
}

export interface RealInjuries {
  /** null when the injury list was never read. */
  readAt: string | null
  stale: boolean
  /** false when we do not know who plays today. */
  scheduleLoaded: boolean
  minimumMinutes: number
  /** The time on the official NBA report, or null when none is stored for today. */
  nbaReportAt: string | null
  /** Teams playing today with no official report, so their statuses are ESPN's. */
  teamsWithoutReport: string[]
  injuries: RealInjury[]
}
