import type { Player } from '../api/types'
import { BackBar } from '../components/BackBar'
import { Face } from '../components/Picture'
import { StoryRows } from '../components/StoryRows'
import { average, gameOf, injuryOf, pra } from '../lookup'
import { NEWS, PLAYERS, PRICE_SETS } from '../mock/data'
import { StatusMark } from '../injuryStatus'

/** Top of the chart's scale, in points, and the bar height it maps to. */
const CHART_MAX = 38
const CHART_HEIGHT = 90
const LABEL_HEIGHT = 22

const barHeight = (points: number) => (points / CHART_MAX) * CHART_HEIGHT

export function PlayerPanel({ player }: { player: Player }) {
  const game = gameOf(player.team)
  const injury = injuryOf(player)
  const oldestFirst = [...player.last10].reverse()
  const over = player.last10.filter((v) => v > player.line).length
  const prices = PRICE_SETS[PLAYERS.indexOf(player) % PRICE_SETS.length]
  const line = player.line.toFixed(1)
  const books = [
    { book: 'book a', line, over: prices[0], under: prices[1] },
    { book: 'book b', line, over: prices[2], under: prices[3] },
    { book: 'book c', line: (player.line + 1).toFixed(1), over: '+102', under: '−124' },
  ]
  const status = game.stale
    ? { text: `stale line ${game.oddsAge}`, className: 'st st-out' }
    : injury
      ? null
      : { text: 'available', className: 'st' }

  return (
    <section className="panel" aria-label="selected player">
      <BackBar>{status ? <span className={status.className}>{status.text}</span> : injury && <StatusMark status={injury.status} />}</BackBar>
      <div className="hero">
        <div className="side wide">
          <Face look={player.look} size={104} />
          <div>
            <div className="h">{player.name}</div>
            <div className="m">
              {player.position} · {player.team} {game.home === player.team ? `vs ${game.away}` : `at ${game.home}`} · {game.tip} et
            </div>
          </div>
        </div>
        <div className="figures">
          <div><div className="h s">{pra(player).toFixed(1)}</div><div className="m">pra</div></div>
          <div><div className="h">{player.points.toFixed(1)}</div><div className="m">points</div></div>
          <div><div className="h">{player.rebounds.toFixed(1)}</div><div className="m">rebounds</div></div>
          <div><div className="h">{player.assists.toFixed(1)}</div><div className="m">assists</div></div>
        </div>
      </div>
      <div className="m note">season averages a game. pra is points + rebounds + assists.</div>
      <div className="two">
        <div>
          <h3>points, last 10 games</h3>
          <div className="l10" role="img" aria-label={`points in the last 10 games, oldest first: ${oldestFirst.join(', ')}`}>
            {oldestFirst.map((v, i) => (
              <div key={i}>
                <i className={v > player.line ? 'o' : undefined} style={{ height: barHeight(v) }} />
                <span>{v}</span>
              </div>
            ))}
            <span className="rule" style={{ bottom: LABEL_HEIGHT + barHeight(player.line) }} />
          </div>
          <div className="m legend">
            <span><span className="sq over" />over {line}: {over}</span>
            <span><span className="sq under" />under: {player.last10.length - over}</span>
            <span>average {average(player.last10).toFixed(1)}</span>
          </div>
        </div>
        <div>
          <h3>points line by book · read {game.oddsAge} ago {game.stale && <span className="a">· stale</span>}</h3>
          <table className={game.stale ? 'small m' : 'small'}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '28%' }}>book</th>
                <th scope="col" className="n" style={{ width: '20%' }}>line</th>
                <th scope="col" className="n" style={{ width: '26%' }}>over</th>
                <th scope="col" className="n" style={{ width: '26%' }}>under</th>
              </tr>
            </thead>
            <tbody>
              {books.map((b) => (
                <tr key={b.book}>
                  <td>{b.book}</td>
                  <td className="n">{b.line}</td>
                  <td className="n">{b.over}</td>
                  <td className="n">{b.under}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <h3>news about {player.team}</h3>
      <StoryRows stories={NEWS.filter((s) => s.team === player.team)} />
    </section>
  )
}
