import type { SlateState } from '../api/games'
import type { NewsState } from '../api/news'
import type { PlayersState } from '../api/players'
import type { RealPlayer } from '../api/types'
import { BackBar } from '../components/BackBar'
import { Headshot } from '../components/Headshot'
import { RelatedNews } from '../components/NewsRows'
import { dayText, readAtText, tipOf } from '../gameTime'
import { StatusMark } from '../injuryStatus'
import { useSelection } from '../selection'

/** Today's game for the player's team, as a way to its page. */
export function TodaysGame({ team, today }: { team: string; today: SlateState }) {
  const { select } = useSelection()
  if (today.kind === 'loading') return <div className="foot">loading games</div>
  if (today.kind === 'error') return <div className="foot"><span className="a">error</span> · could not load games</div>
  if (!today.slate.readAt) return <div className="foot">today's schedule is not loaded</div>
  const game = today.slate.games.find((g) => g.away.abbreviation === team || g.home.abbreviation === team)
  if (!game) return <div className="kv m">{team} has no game today</div>
  return (
    <button type="button" className="kv" onClick={() => select({ kind: 'realGame', id: game.id })}>
      today: {game.away.abbreviation} at {game.home.abbreviation} · {tipOf(game)} et
      {today.slate.stale && <span className="m"> · <span className="a">stale</span> schedule</span>}
    </button>
  )
}

function Averages({ player, readAt, stale }: { player: RealPlayer; readAt: string | null; stale: boolean }) {
  if (!readAt) return <div className="foot">season averages are not loaded</div>
  if (player.season === null) return <div className="kv m">no games this season or last</div>
  const season = `${player.season - 1}-${String(player.season % 100).padStart(2, '0')}`
  const figures = [['pra', player.pra], ['points', player.points], ['rebounds', player.rebounds], ['assists', player.assists]] as const
  return (
    <>
      <div className="figures">
        {figures.map(([label, value]) => (
          <div key={label}>
            <div className={stale ? 'h m' : label === 'pra' ? 'h s' : 'h'}>{value?.toFixed(1)}</div>
            <div className="m">{label}</div>
          </div>
        ))}
      </div>
      <div className="m note">averages a game over {player.games} games, {season}. pra is points + rebounds + assists.</div>
      <div className="foot">{stale && <><span className="a">stale</span> · </>}averages read {readAtText(readAt)}</div>
    </>
  )
}

export function RealPlayerPanel({ id, players, today, news }: { id: number; players: PlayersState; today: SlateState; news: NewsState }) {
  const roster = players.kind === 'ready' ? players.roster : null
  const player = roster?.players.find((p) => p.id === id)
  // "Available" on the report is not an injury.
  const status = player?.status === 'Available' ? null : player?.status
  return (
    <section className="panel" aria-label="selected player">
      <BackBar>{status && <StatusMark status={status} />}</BackBar>
      {!roster || !player ? (
        <div className="foot">
          {players.kind === 'loading' ? 'loading player' : players.kind === 'error'
            ? <><span className="a">error</span> · could not load players</> : 'player not found'}
        </div>
      ) : (
        <>
          <div className="hero">
            <div className="side wide">
              <Headshot key={player.id} playerId={player.id} height={104} />
              <div>
                <div className="h">{player.name}</div>
                <div className="m">{[player.position, player.jersey && `#${player.jersey}`, player.team].filter(Boolean).join(' · ')}</div>
              </div>
            </div>
          </div>
          <TodaysGame team={player.team} today={today} />
          <Averages player={player} readAt={roster.readAt} stale={roster.stale} />
          {status && player.reportDate && (
            <div className="kv">
              <StatusMark status={status} />
              <span className="m"> nba report, {dayText(player.reportDate)}{player.reason && ` · ${player.reason}`}</span>
            </div>
          )}
          <RelatedNews state={news} about={(s) => s.playerIds.includes(player.id)} />
          <div className="foot">LOG for game history · splits and odds: not loaded</div>
        </>
      )}
    </section>
  )
}
