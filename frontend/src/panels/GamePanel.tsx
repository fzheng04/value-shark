import type { Game, TeamCode } from '../api/types'
import { BackBar } from '../components/BackBar'
import { Face, TeamLogo } from '../components/Picture'
import { StoryRows } from '../components/StoryRows'
import { inGame, PLAYERS_BY_PRA, pra, signed } from '../lookup'
import { INJURIES, NEWS, NEWS_READ_AT, TEAMS } from '../mock/data'
import { useSelection } from '../selection'

function Side({ team }: { team: TeamCode }) {
  return (
    <div className="side">
      <TeamLogo team={team} size={64} />
      <div>
        <div className="h">{team}</div>
        <div className="m">{TEAMS[team].name} · {TEAMS[team].record}</div>
      </div>
    </div>
  )
}

export function GamePanel({ game }: { game: Game }) {
  const { select } = useSelection()
  const move = game.total - game.totalOpen
  const injuries = INJURIES.filter(inGame(game))
  const books = [
    { book: 'book a', spread: game.spread, total: game.total },
    { book: 'book b', spread: game.spread, total: game.total },
    { book: 'book c', spread: game.spread - 0.5, total: game.total + 1 },
  ]
  const figure = game.stale ? 'h m' : 'h'
  return (
    <section className="panel" aria-label="selected game">
      <BackBar><span className="m">tips {game.tip} et</span></BackBar>
      <div className="hero">
        <Side team={game.away} />
        <span className="m">at</span>
        <Side team={game.home} />
        <div className="n">
          <div className={figure}>{game.favorite} {signed(game.spread)}</div>
          <div className="m">spread · opened {signed(game.spreadOpen)}</div>
        </div>
        <div className="n">
          <div className={figure}>{game.total.toFixed(1)}</div>
          <div className="m">total · move {move ? `${move > 0 ? '▲' : '▼'} ${Math.abs(move).toFixed(1)}` : 'none'}</div>
        </div>
      </div>
      <div className="two">
        <div>
          <h3>odds by book · read {game.oddsAge} ago {game.stale && <span className="a">· stale</span>}</h3>
          <table className={game.stale ? 'small m' : 'small'}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '34%' }}>book</th>
                <th scope="col" className="n" style={{ width: '36%' }}>spread</th>
                <th scope="col" className="n" style={{ width: '30%' }}>total</th>
              </tr>
            </thead>
            <tbody>
              {books.map((b) => (
                <tr key={b.book}>
                  <td>{b.book}</td>
                  <td className="n">{game.favorite} {signed(b.spread)}</td>
                  <td className="n">{b.total.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <h3>injuries · read {NEWS_READ_AT}</h3>
          {injuries.map((i) => (
            <div key={i.player} className="kv">
              <span>{i.player} <span className="m">{i.team} · {i.reason}</span></span>
              <span className={`st ${i.status === 'out' ? 'st-out' : 'st-q'}`}>{i.status}</span>
            </div>
          ))}
          {!injuries.length && <div className="kv m">none listed</div>}
        </div>
      </div>
      <h3>players in this game</h3>
      {PLAYERS_BY_PRA.filter(inGame(game)).map((p) => (
        <button key={p.ticker} type="button" className="row p" onClick={() => select({ kind: 'player', id: p.ticker })}>
          <Face look={p.look} size={44} />
          <span>
            <span className="ab">{p.name}</span>
            <span className="m">{p.team} · {p.position}</span>
          </span>
          <span className="n">
            <span className="ab">{pra(p).toFixed(1)}</span>
            <span className="m">pra</span>
          </span>
        </button>
      ))}
      <h3>news about these teams</h3>
      <StoryRows stories={NEWS.filter(inGame(game))} />
    </section>
  )
}
