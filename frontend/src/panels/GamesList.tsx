import type { SlateState } from '../api/games'
import type { Live } from '../api/live'
import type { RealSide } from '../api/types'
import { RealTeamLogo } from '../components/RealTeamLogo'
import { readAtText, tipOf } from '../gameTime'
import { useSelection } from '../selection'

function Team({ side, score }: { side: RealSide; score?: number }) {
  return (
    <>
      <RealTeamLogo abbreviation={side.abbreviation} size={32} />
      <span><span className="ab">{side.abbreviation}</span>{score === undefined ? <span className="m">{side.record ?? '—'}</span> : <span className="big">{score}</span>}</span>
    </>
  )
}

function Games({ state, live }: { state: SlateState; live: Live }) {
  const { selection, select } = useSelection()
  if (state.kind === 'loading') return <div className="foot">loading games</div>
  if (state.kind === 'error') return <div className="foot"><span className="a">error</span> · could not load games</div>

  const { readAt, stale, games } = state.slate
  if (!readAt) return <div className="foot">today's schedule is not loaded</div>
  const oldScores = live.lost || live.scores?.stale
  return (
    <>
      {games.map((g) => {
        const found = live.scores?.games.find((s) => s.gameId === g.id)
        const score = found && found.state !== 'pre' ? found : undefined
        return (
        <button
          key={g.id}
          type="button"
          className={selection?.kind === 'realGame' && selection.id === g.id ? 'row g on' : 'row g'}
          onClick={() => select({ kind: 'realGame', id: g.id })}
        >
          <Team side={g.away} score={score?.awayScore} />
          <span className="m">at</span>
          <Team side={g.home} score={score?.homeScore} />
          <span className={(score ? oldScores : stale) ? 'n m' : 'n'}>{score ? score.detail.toLowerCase() : tipOf(g)}</span>
        </button>
        )
      })}
      {!games.length && <div className="foot">no games today</div>}
      <div className="foot">
        {stale && <><span className="a">stale</span> · </>}espn schedule, read {readAtText(readAt)}
      </div>
      {live.scores && !live.scores.readAt && <div className="foot"><span className="a">error</span> · could not read scores from espn</div>}
      {live.scores?.readAt && (
        <div className="foot">
          {oldScores && <><span className="a">stale</span> · </>}espn scores, read {readAtText(live.scores.readAt)}
        </div>
      )}
    </>
  )
}

export function GamesList({ state, live }: { state: SlateState; live: Live }) {
  return (
    <section className="panel">
      <div className="ph"><h2>today's games</h2><span>tip, et</span></div>
      <Games state={state} live={live} />
    </section>
  )
}
