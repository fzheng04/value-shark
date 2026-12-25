import { TeamLogo } from '../components/Picture'
import { GAMES, TEAMS } from '../mock/data'
import { useSelection } from '../selection'

export function GamesList() {
  const { selection, select } = useSelection()
  return (
    <section className="panel">
      <div className="ph"><h2>today's games</h2><span>tip, et</span></div>
      {GAMES.map((g) => (
        <button
          key={g.id}
          type="button"
          className={selection?.kind === 'game' && selection.id === g.id ? 'row g on' : 'row g'}
          onClick={() => select({ kind: 'game', id: g.id })}
        >
          <TeamLogo team={g.away} size={32} />
          <span><span className="ab">{g.away}</span><span className="m">{TEAMS[g.away].record}</span></span>
          <span className="m">at</span>
          <TeamLogo team={g.home} size={32} />
          <span><span className="ab">{g.home}</span><span className="m">{TEAMS[g.home].record}</span></span>
          <span className="n">{g.tip}</span>
        </button>
      ))}
    </section>
  )
}
