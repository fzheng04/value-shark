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
  /** The official report's word, such as "Out" or "Probable". */
  status: string
  /** The date of the report this comes from when the team has not filed today's, else null. */
  carriedFrom: string | null
  /** The official report's reason. */
  reason: string | null
  bodyPart: string | null
  note: string | null
  reportedAt: string | null
  /** null, with the next two, for a player with no minutes this season or last. */
  averageMinutes: number | null
  minutesGames: number | null
  /** End year of the season the average comes from. */
  minutesSeason: number | null
}

export interface TeamNote {
  team: string
  filed: boolean
  /** The date of the older report shown for a team that has not filed, or null. */
  carriedFrom: string | null
  /** Names on the report we could not match, so they are not listed. */
  unmatched: number
}

export interface RealInjuries {
  /** null when the injury list was never read. */
  readAt: string | null
  stale: boolean
  /** false when we do not know who plays today. */
  scheduleLoaded: boolean
  /** The time on the official NBA report, or null when none is stored for today. */
  nbaReportAt: string | null
  /** Teams playing today that have not filed, or with names we could not match. */
  teamNotes: TeamNote[]
  injuries: RealInjury[]
}

// Mirrors the backend's LiveDto.

export type LiveState = 'pre' | 'in' | 'post'

export interface LiveScore {
  gameId: number
  state: LiveState
  /** The source's clock text, such as "1:11 - 1st". */
  detail: string
  awayScore: number
  homeScore: number
}

export interface LiveScores {
  sport: string
  /** null when the source could not be read at all. */
  readAt: string | null
  stale: boolean
  games: LiveScore[]
}

export interface PlayerLine {
  sourceId: number
  name: string
  starter: boolean
  didNotPlay: boolean
  stats: string[]
}

export interface TeamBox {
  abbreviation: string
  score: number
  periods: string[]
  columns: string[]
  players: PlayerLine[]
  totals: string[]
}

export interface LiveBox {
  gameId: number
  sport: string
  readAt: string | null
  stale: boolean
  /** The away team comes first. */
  box: { state: LiveState; detail: string; teams: TeamBox[] } | null
}

export interface Leader {
  playerId: number
  name: string
  team: string
  gameId: number
  state: LiveState
  /** The source's clock text, null before tip-off. */
  detail: string | null
  /** Season averages before tip-off, today's figures after it. */
  pra: number
  points: number
  rebounds: number
  assists: number
  /** Games in the average, or null for today's figures. */
  games: number | null
  lastSeason: boolean
  /** Doubtful, Questionable or Probable before tip-off, else null. */
  status: string | null
}

export interface Leaders {
  sport: string
  /** null when the scores could not be read, so nobody can be ranked. */
  readAt: string | null
  stale: boolean
  averagesLoaded: boolean
  players: Leader[]
  /** Started games with no box score, whose players are left out. */
  missingGames: number[]
}

// Mirrors the backend's PlayersDto.

export interface RealPlayer {
  id: number
  name: string
  team: string
  position: string | null
  jersey: string | null
  /** The word on the last official report the team filed, or null if not on it. */
  status: string | null
  reason: string | null
  reportDate: string | null
  /** End year of the averages' season. null, with the figures after it, for no games. */
  season: number | null
  games: number | null
  points: number | null
  rebounds: number | null
  assists: number | null
  pra: number | null
}

export interface RealPlayers {
  /** When the season averages were read, or null if never. */
  readAt: string | null
  stale: boolean
  players: RealPlayer[]
}

// Mirrors the backend's NewsDto.

export interface RealStory {
  id: number
  headline: string
  summary: string | null
  /** The article on ESPN. We do not store its text. */
  url: string
  imageUrl: string | null
  publishedAt: string
  teams: string[]
  playerIds: number[]
}

export interface RealNews {
  /** When ESPN's feed was last read, or null if never. */
  readAt: string | null
  stale: boolean
  items: RealStory[]
}

// Mirrors GameLogDto. Team results omit individual statistics.
export interface GameLog {
  readAt: string | null
  stale: boolean
  games: {
    date: string
    team: string
    opponent: string
    home: boolean
    score: number
    opponentScore: number
    minutes: number | null
    points: number | null
    rebounds: number | null
    assists: number | null
    steals: number | null
    blocks: number | null
    turnovers: number | null
    fouls: number | null
    offensiveRebounds: number | null
    defensiveRebounds: number | null
    fieldGoalsMade: number | null
    fieldGoalsAttempted: number | null
    threePointFieldGoalsMade: number | null
    threePointFieldGoalsAttempted: number | null
    freeThrowsMade: number | null
    freeThrowsAttempted: number | null
    plusMinus: number | null
  }[]
}
