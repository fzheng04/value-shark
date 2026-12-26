import type { SlateState } from '../api/games'
import type { Live } from '../api/live'
import type { Leader, RealGame } from '../api/types'
import { Headshot } from '../components/Headshot'
import { tipOf } from '../gameTime'
import { StatusMark } from '../injuryStatus'
import { useSelection } from '../selection'

const matchup = (game: RealGame) => `${game.away.abbreviation} @ ${game.home.abbreviation}`

/** Such as "NY · final", or "NY · 7:30 pm · avg 25 g". */
function about(p: Leader, games: RealGame[]): string {
  if (p.state !== 'pre') return `${p.team} · ${p.detail?.toLowerCase()}`
  const game = games.find((g) => g.id === p.gameId)
  const average = `avg ${p.games} g${p.lastSeason ? ' last season' : ''}`
  return [p.team, game && tipOf(game), average].filter(Boolean).join(' · ')
}

/** Averages show one decimal; a single game's figures are whole. */
const figure = (p: Leader, value: number) => value.toFixed(p.state === 'pre' ? 1 : 0)

function Rows({ games, live }: { games: RealGame[]; live: Live }) {
  const { select } = useSelection()
  const { leaders, lost } = live
  if (!leaders) {
    return <div className="foot">{lost ? <><span className="a">error</span> · could not load players</> : 'loading players'}</div>
  }
  if (!leaders.readAt) return <div className="foot"><span className="a">error</span> · could not read scores from espn</div>

  const old = lost || leaders.stale
  const missing = games.filter((g) => leaders.missingGames.includes(g.id)).map(matchup)
  return (
    <>
      {leaders.players.map((p) => (
        <button key={p.playerId} type="button" className="row p real" onClick={() => select({ kind: 'realGame', id: p.gameId })}>
          <Headshot playerId={p.playerId} height={44} />
          <span>
            <span className="ab">{p.name}{p.status && <> <StatusMark status={p.status} /></>}</span>
            <span className="m">{figure(p, p.points)} p · {figure(p, p.rebounds)} r · {figure(p, p.assists)} a</span>
            <span className="m about">{about(p, games)}</span>
          </span>
          <span className={old ? 'ab pra m' : 'ab pra'}>{figure(p, p.pra)}</span>
        </button>
      ))}
      {!leaders.players.length && <div className="foot">no players to show</div>}
      {!leaders.averagesLoaded && <div className="foot">season averages are not loaded</div>}
      {missing.length > 0 && <div className="foot"><span className="a">error</span> · no box score for {missing.join(', ')}</div>}
      {old && <div className="foot"><span className="a">stale</span> · figures may be out of date</div>}
    </>
  )
}

export function TopPlayers({ state, live }: { state: SlateState; live: Live }) {
  const games = state.kind === 'ready' ? state.slate.games : []
  return (
    <section className="panel">
      <div className="ph"><h2>top players today</h2><span>pra</span></div>
      <Rows games={games} live={live} />
      <div className="foot">points + rebounds + assists: today's once a game starts, else the season average. ruled-out players are not listed.</div>
    </section>
  )
}
