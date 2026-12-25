import { Face } from '../components/Picture'
import { PLAYERS_BY_PRA, pra } from '../lookup'
import { useSelection } from '../selection'

export function TopPlayers() {
  const { selection, select } = useSelection()
  return (
    <section className="panel">
      <div className="ph"><h2>top players tonight</h2><span>season pra</span></div>
      {PLAYERS_BY_PRA.map((p) => (
        <button
          key={p.ticker}
          type="button"
          className={selection?.kind === 'player' && selection.id === p.ticker ? 'row p on' : 'row p'}
          onClick={() => select({ kind: 'player', id: p.ticker })}
        >
          <Face look={p.look} size={44} />
          <span>
            <span className="ab">{p.name}</span>
            <span className="m">{p.points.toFixed(1)} p · {p.rebounds.toFixed(1)} r · {p.assists.toFixed(1)} a</span>
          </span>
          <span className="ab pra">{pra(p).toFixed(1)}</span>
        </button>
      ))}
      <div className="foot">pra is points + rebounds + assists a game. ruled-out players are not listed.</div>
    </section>
  )
}
