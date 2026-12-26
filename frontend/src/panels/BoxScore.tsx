import type { LiveBox, TeamBox } from '../api/types'
import { clockSecondsText } from '../gameTime'

function Lines({ team }: { team: TeamBox }) {
  const played = team.players.filter((p) => !p.didNotPlay)
  const sat = team.players.filter((p) => p.didNotPlay)
  const bench = played.findIndex((p) => !p.starter)
  return (
    <>
      <h3>{team.abbreviation}</h3>
      <div className="scroll">
        <table className="small">
          <thead>
            <tr>
              <th>player</th>
              {team.columns.map((c) => <th key={c} className="n">{c.toLowerCase()}</th>)}
            </tr>
          </thead>
          <tbody>
            {played.map((p, row) => (
              <tr key={p.sourceId} className={row === bench && row > 0 ? 'bench' : undefined}>
                <td>{p.name}</td>
                {team.columns.map((c, i) => <td key={c} className="n">{p.stats[i] || '—'}</td>)}
              </tr>
            ))}
            {team.totals.length > 0 && (
              <tr className="totals">
                <td>team</td>
                {team.columns.map((c, i) => <td key={c} className="n">{team.totals[i]}</td>)}
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {sat.length > 0 && <div className="note m">did not play: {sat.map((p) => p.name).join(', ')}</div>}
    </>
  )
}

export function BoxScore({ live, lost }: { live: LiveBox | null; lost: boolean }) {
  if (!live) {
    return <div className="foot">{lost ? <><span className="a">error</span> · could not load the box score</> : 'loading box score'}</div>
  }
  if (!live.box || !live.readAt) return <div className="foot"><span className="a">error</span> · could not read the box score from espn</div>

  const { box, readAt, stale } = live
  const { teams, state } = box
  const started = teams.some((t) => t.players.length > 0)
  const periods = Math.max(...teams.map((t) => t.periods.length))
  return (
    <div className={stale || lost ? 'm' : undefined}>
      {!started && <div className="foot">{state === 'pre' ? 'no box score before tip-off' : 'no box score from espn'}</div>}
      {periods > 0 && (
        <table className="small">
          <thead>
            <tr>
              <th>team</th>
              {Array.from({ length: periods }, (_, i) => <th key={i} className="n">{i < 4 ? `q${i + 1}` : `ot${i - 3}`}</th>)}
              <th className="n">total</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((t) => (
              <tr key={t.abbreviation}>
                <td>{t.abbreviation}</td>
                {Array.from({ length: periods }, (_, i) => <td key={i} className="n">{t.periods[i] ?? '—'}</td>)}
                <td className="n big">{t.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {started && teams.map((t) => <Lines key={t.abbreviation} team={t} />)}
      <div className="foot">
        {(stale || lost) && <><span className="a">stale</span> · </>}espn box score, read {clockSecondsText(readAt)}
      </div>
    </div>
  )
}
