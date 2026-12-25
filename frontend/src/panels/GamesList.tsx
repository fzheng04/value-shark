import type { SlateState } from '../api/games'
import type { RealSide } from '../api/types'
import { RealTeamLogo } from '../components/RealTeamLogo'
import { readAtText, tipOf } from '../gameTime'
import { useSelection } from '../selection'

function Team({ side }: { side: RealSide }) {
  return (
    <>
      <RealTeamLogo abbreviation={side.abbreviation} size={32} />
      <span><span className="ab">{side.abbreviation}</span><span className="m">{side.record ?? '—'}</span></span>
    </>
  )
}

function Games({ state }: { state: SlateState }) {
  const { selection, select } = useSelection()
  if (state.kind === 'loading') return <div className="foot">loading games</div>
  if (state.kind === 'error') return <div className="foot"><span className="a">error</span> · could not load games</div>

  const { readAt, stale, games } = state.slate
  if (!readAt) return <div className="foot">today's schedule is not loaded</div>
  return (
    <>
      {games.map((g) => (
        <button
          key={g.id}
          type="button"
          className={selection?.kind === 'realGame' && selection.id === g.id ? 'row g on' : 'row g'}
          onClick={() => select({ kind: 'realGame', id: g.id })}
        >
          <Team side={g.away} />
          <span className="m">at</span>
          <Team side={g.home} />
          <span className={stale ? 'n m' : 'n'}>{tipOf(g)}</span>
        </button>
      ))}
      {!games.length && <div className="foot">no games today</div>}
      <div className="foot">
        {stale && <><span className="a">stale</span> · </>}espn schedule, read {readAtText(readAt)}
      </div>
    </>
  )
}

export function GamesList({ state }: { state: SlateState }) {
  return (
    <section className="panel">
      <div className="ph"><h2>today's games</h2><span>tip, et</span></div>
      <Games state={state} />
    </section>
  )
}
