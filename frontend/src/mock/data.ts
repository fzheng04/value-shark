// Synthetic data for building the UI. Every team, player, book and figure is invented.
// Replace with backend calls; nothing outside this folder should define data.
import type { Game, Injury, Player, SplitAnswer, Story, Team, TeamCode } from '../api/types'
import { ART } from './art'

export const CLOCK = 'fri dec 25 · 6:04 pm et'
export const FRESHNESS = 'odds 6:04 pm · injuries 5:40 pm · stats dec 24'
export const NEWS_READ_AT = '5:40 pm et'

const team = (code: TeamCode, name: string, record: string): Team => ({ code, name, record })

export const TEAMS: Record<TeamCode, Team> = {
  FOG: team('FOG', 'Fogport', '11–18'),
  GRV: team('GRV', 'Grove', '16–14'),
  SUM: team('SUM', 'Summit', '17–12'),
  HBR: team('HBR', 'Harbor', '19–10'),
  PIN: team('PIN', 'Pines', '14–15'),
  MSA: team('MSA', 'Mesa', '21–8'),
  RDG: team('RDG', 'Ridge', '20–10'),
  TDE: team('TDE', 'Tide', '15–14'),
  DLT: team('DLT', 'Delta', '9–20'),
  QRY: team('QRY', 'Quarry', '18–11'),
}

export const GAMES: Game[] = [
  { id: 'g1', tip: '7:00 pm', away: 'FOG', home: 'GRV', favorite: 'GRV', spread: -2.5, spreadOpen: -2.5, total: 221.5, totalOpen: 223.5, oddsAge: '38m', stale: true },
  { id: 'g2', tip: '7:30 pm', away: 'SUM', home: 'HBR', favorite: 'HBR', spread: -2.5, spreadOpen: -4.5, total: 226.5, totalOpen: 228.5, oddsAge: '4m', stale: false },
  { id: 'g3', tip: '8:00 pm', away: 'PIN', home: 'MSA', favorite: 'MSA', spread: -6.5, spreadOpen: -5.5, total: 231.5, totalOpen: 230.5, oddsAge: '4m', stale: false },
  { id: 'g4', tip: '9:00 pm', away: 'RDG', home: 'TDE', favorite: 'RDG', spread: -1.5, spreadOpen: -1.5, total: 224.5, totalOpen: 224.5, oddsAge: '4m', stale: false },
  { id: 'g5', tip: '10:00 pm', away: 'DLT', home: 'QRY', favorite: 'QRY', spread: -3.5, spreadOpen: -5.5, total: 219.5, totalOpen: 221.5, oddsAge: '4m', stale: false },
]

export const INJURIES: Injury[] = [
  { player: 'OKAFOR', team: 'HBR', reason: 'knee', status: 'out' },
  { player: 'PELL', team: 'DLT', reason: 'back', status: 'out' },
  { player: 'VANCE', team: 'HBR', reason: 'ankle', status: 'questionable' },
  { player: 'LUND', team: 'PIN', reason: 'illness', status: 'questionable' },
  { player: 'TREVANE', team: 'QRY', reason: 'hamstring', status: 'questionable' },
]

export const PLAYERS: Player[] = [
  { ticker: 'KESTREL', name: 'J. Kestrel', position: 'guard', team: 'RDG', look: 0, points: 29.1, rebounds: 5.4, assists: 7.1, line: 28.5, last10: [33, 27, 30, 25, 36, 29, 22, 31, 34, 26] },
  { ticker: 'ADEYEMI', name: 'T. Adeyemi', position: 'forward', team: 'PIN', look: 1, points: 27.4, rebounds: 9.8, assists: 3.0, line: 27.5, last10: [24, 31, 28, 19, 30, 26, 33, 25, 22, 29] },
  { ticker: 'SOLANO', name: 'R. Solano', position: 'guard', team: 'MSA', look: 2, points: 26.2, rebounds: 4.6, assists: 8.3, line: 25.5, last10: [28, 26, 30, 24, 27, 21, 32, 29, 25, 28] },
  { ticker: 'MARLOW', name: 'D. Marlow', position: 'guard', team: 'HBR', look: 3, points: 23.9, rebounds: 4.2, assists: 6.5, line: 24.5, last10: [31, 18, 24, 26, 21, 23, 28, 20, 22, 27] },
  { ticker: 'TREVANE', name: 'C. Trevane', position: 'forward', team: 'QRY', look: 4, points: 23.3, rebounds: 7.7, assists: 2.9, line: 22.5, last10: [17, 25, 22, 28, 20, 24, 19, 26, 23, 21] },
  { ticker: 'HALLORAN', name: 'S. Halloran', position: 'center', team: 'SUM', look: 5, points: 22.8, rebounds: 11.6, assists: 2.4, line: 21.5, last10: [24, 20, 23, 18, 26, 22, 25, 19, 21, 27] },
  { ticker: 'MARLOWE', name: 'T. Marlowe', position: 'forward', team: 'GRV', look: 6, points: 21.6, rebounds: 8.1, assists: 3.3, line: 21.5, last10: [20, 23, 17, 25, 22, 19, 28, 21, 16, 24] },
  { ticker: 'BASKIN', name: 'L. Baskin', position: 'guard', team: 'TDE', look: 7, points: 20.9, rebounds: 3.8, assists: 5.9, line: 20.5, last10: [22, 18, 25, 21, 19, 24, 15, 23, 20, 26] },
]

/** Over and under prices for books a and b; players take these in turn. */
export const PRICE_SETS = [
  ['−112', '−108', '−105', '−115'],
  ['−110', '−110', '−108', '−112'],
  ['−114', '−106', '−110', '−110'],
]

export const SAMPLE_QUESTION = 'what does marlow average at home when okafor is out'

export const SAMPLE_ANSWER: SplitAnswer = {
  average: 26.5,
  comparison: 23.9,
  comparisonGames: 28,
  line: 24.5,
  filters: ['season 2026-27', 'home', 'OKAFOR out'],
  games: [
    { date: 'dec 23', opponent: 'SUM', points: 31 },
    { date: 'dec 19', opponent: 'MSA', points: 24 },
    { date: 'dec 10', opponent: 'PIN', points: 28 },
    { date: 'dec 6', opponent: 'GRV', points: 22 },
    { date: 'nov 29', opponent: 'FOG', points: 33 },
    { date: 'nov 22', opponent: 'SUM', points: 27 },
    { date: 'nov 14', opponent: 'MSA', points: 19 },
    { date: 'nov 8', opponent: 'PIN', points: 28 },
  ],
}

const story = (
  id: string, team: TeamCode, age: string, author: string, picture: keyof typeof ART,
  alt: string, headline: string, body: string[], summary = '',
): Story => ({ id, team, age, author, picture: ART[picture], alt, headline, body, summary })

export const NEWS: Story[] = [
  story('n0', 'HBR', '1h', 'A. Writer', 'bench', 'a jersey over an empty chair on the bench', 'Okafor ruled out for tonight, and Harbor’s line drops', [
    'Harbor will be without Okafor tonight. The team listed soreness in one knee and gave no date for a return.',
    'The spread opened with Harbor at −4.5 and has moved to −2.5. The total has come down two points to 226.5.',
    'Marlow averages 26.0 points in the 11 games Okafor has missed this season, against 23.9 in all games. Vance is questionable with an ankle problem, so the rotation could be shorter still.',
    'Tip is at 7:30 pm et.',
  ], 'Harbor opened at −4.5 against Summit and now sit at −2.5. Marlow is expected to carry more of the scoring.'),
  story('n1', 'QRY', '2h', 'B. Writer', 'hurt', 'portrait of Trevane', 'Trevane questionable with a sore hamstring', [
    'Trevane is questionable for tonight’s game against Delta. Quarry say they will decide after warmups.',
    'The forward leads the team at 23.3 points a game. The spread has moved from −5.5 to −3.5 since it opened.',
  ]),
  story('n2', 'DLT', '2h', 'C. Writer', 'empty', 'a court seen from above', 'Pell to miss a third straight game for Delta', [
    'Pell stays out with back tightness and will miss a third straight game.',
    'Delta have not given a return date.',
  ]),
  story('n3', 'PIN', '3h', 'A. Writer', 'ball', 'a basketball on an empty floor', 'Lund a game-time call after sitting out shootaround', [
    'Lund is questionable with illness and did not take part in this morning’s shootaround.',
    'Pines will decide close to the 8:00 pm et tip at Mesa.',
  ]),
  story('n4', 'HBR', '5h', 'D. Writer', 'hoop', 'a shot on its way to the rim', 'Harbor keep the same starting guards', [
    'Marlow starts again in the backcourt as Harbor keep the same pair of guards.',
    'The change comes up front, where Okafor is out.',
  ]),
  story('n5', 'MSA', '6h', 'B. Writer', 'arena', 'an arena before a game', 'Mesa list nobody on the injury report', [
    'Mesa have their full rotation for tonight’s game against Pines.',
    'They are 21–8, the best record among teams playing today.',
  ]),
  story('n6', 'TDE', '8h', 'C. Writer', 'back', 'portrait of Baskin', 'Baskin back to a full practice', [
    'Baskin took part in a full practice and is not on tonight’s injury report.',
    'Tide host Ridge at 9:00 pm et.',
  ]),
  story('n7', 'SUM', '9h', 'D. Writer', 'road', 'a road through mountains', 'Summit finish a four-game road trip tonight', [
    'Tonight at Harbor is the last stop of a four-game trip.',
    'Summit go home at the weekend.',
  ]),
  story('n8', 'FOG', '11h', 'A. Writer', 'board', 'a play drawn on a coach’s board', 'Fogport change their starting forwards', [
    'Reyes moves to the bench as Fogport try a different starting group at Grove.',
    'Fogport are 11–18.',
  ]),
  story('n9', 'RDG', '1d', 'B. Writer', 'top', 'portrait of Kestrel', 'Kestrel leads Ridge in scoring again', [
    'Kestrel averages 29.1 points a game this season, the most of anyone playing today.',
    'Ridge are 20–10.',
  ]),
]
