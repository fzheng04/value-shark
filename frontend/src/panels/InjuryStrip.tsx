import { gameOf } from '../lookup'
import { INJURIES } from '../mock/data'
import { useSelection } from '../selection'

export function InjuryStrip() {
  const { select } = useSelection()
  return (
    <section className="panel inj" aria-label="injuries tonight">
      <h2>injuries tonight</h2>
      {INJURIES.map((i) => (
        <button key={i.player} type="button" onClick={() => select({ kind: 'game', id: gameOf(i.team).id })}>
          <span className={`st ${i.status === 'out' ? 'st-out' : 'st-q'}`}>{i.status}</span>
          <span>{i.player}</span>
          <span className="m">{i.team} · {i.reason}</span>
        </button>
      ))}
    </section>
  )
}
