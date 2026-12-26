import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { LiveBox, TeamBox } from '../../src/api/types'
import { BoxScore } from '../../src/panels/BoxScore'

// Cut down from backend/src/test/resources/fixtures/espn_summary_in.json
const team: TeamBox = {
  abbreviation: 'OKC',
  score: 26,
  periods: ['26'],
  columns: ['MIN', 'PTS', 'FG'],
  players: [
    { sourceId: 4222252, name: 'Isaiah Hartenstein', starter: true, didNotPlay: false, stats: ['7', '0', '0-1'] },
    { sourceId: 4684208, name: 'Brooks Barnhizer', starter: false, didNotPlay: true, stats: [] },
  ],
  totals: ['', '26', '12-26'],
}

const live: LiveBox = {
  gameId: 4,
  sport: 'nba',
  readAt: '2026-12-26T01:40:05Z',
  stale: false,
  box: { state: 'in', detail: 'End of 1st', teams: [team] },
}

const render = (box: LiveBox | null, lost = false) => renderToStaticMarkup(<BoxScore live={box} lost={lost} />)

describe('box score', () => {
  // Quarter scores and player lines include bench absences and the read time.
  it('shows quarters, player lines, who sat and the read time', () => {
    const html = render(live)
    for (const text of ['q1', 'Isaiah Hartenstein', '0-1', '12-26', 'did not play: Brooks Barnhizer', 'read 8:40:05 pm et']) {
      expect(html).toContain(text)
    }
    expect(html).not.toContain('stale')
  })

  // The panel distinguishes a pending box score from a failed request.
  it('has loading and error states', () => {
    expect(render(null)).toContain('loading box score')
    expect(render(null, true)).toContain('could not load the box score')
    expect(render({ ...live, readAt: null, box: null })).toContain('could not read the box score')
  })

  // Either an old source or a lost connection marks the box score stale.
  it('says stale when the source or our backend stops updating', () => {
    expect(render({ ...live, stale: true })).toContain('stale')
    expect(render(live, true)).toContain('stale')
  })

  // Player statistics stay hidden before tip-off.
  it('shows no lines before tip-off', () => {
    const waiting = { ...team, score: 0, periods: [], players: [], totals: [] }
    const html = render({ ...live, box: { state: 'pre', detail: '10:30 pm', teams: [waiting] } })
    expect(html).toContain('no box score before tip-off')
    expect(html).not.toContain('<table')
  })
})
