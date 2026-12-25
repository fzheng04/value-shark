import type { SplitAnswer } from '../api/types'
import { signed } from '../lookup'

const SMALL_SAMPLE = 10

export function Answer({ answer }: { answer: SplitAnswer }) {
  const count = answer.games.length
  const difference = answer.average - answer.comparison
  const over = answer.games.filter((g) => g.points > answer.line).length
  return (
    <div className="ans">
      <div>
        <div className="key-figure">
          <span className="s">{answer.average.toFixed(1)}</span>
          <span>points a game · {count} games</span>
        </div>
        <div className="comparison">
          all games {answer.comparison.toFixed(1)} · {answer.comparisonGames} games · difference {difference > 0 ? '+' : ''}{signed(difference)}
        </div>
        <div className="chips filters">
          {answer.filters.map((f) => <span key={f} className="st">{f}</span>)}
          {count < SMALL_SAMPLE && <span className="st st-q">small sample · {count} games</span>}
        </div>
      </div>
      <div className="games">
        <div className="m">the {count} games · {over} of {count} over {answer.line}</div>
        <div className="gl">
          {answer.games.map((g) => (
            <div key={g.date}>
              <span className="m">{g.date}</span>
              <span className="m">vs {g.opponent}</span>
              <span className={g.points > answer.line ? undefined : 'm'}>{g.points}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
