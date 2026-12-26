import type { InjuryState } from '../api/injuries'
import type { Live } from '../api/live'
import type { NewsState } from '../api/news'
import type { RealGame, RealInjury, RealSide } from '../api/types'
import { BackBar } from '../components/BackBar'
import { Headshot } from '../components/Headshot'
import { RelatedNews } from '../components/NewsRows'
import { RealTeamLogo } from '../components/RealTeamLogo'
import { dayText, readAtText, tipOf } from '../gameTime'
import { StatusMark } from '../injuryStatus'
import { BoxScore } from './BoxScore'

function Side({ side, score }: { side: RealSide; score?: number }) {
  return (
    <div className="side">
      <RealTeamLogo abbreviation={side.abbreviation} size={64} />
      <div>
        <div className="h">{side.abbreviation}</div>
        <div className="m">{side.name} · {side.record ?? 'no record'}</div>
      </div>
      {score !== undefined && <span className="h">{score}</span>}
    </div>
  )
}

/** Such as "35.9 min over 25 games, 2026-27". */
function minutesText(i: RealInjury): string {
  if (i.averageMinutes === null || i.minutesSeason === null) return 'no minutes this season or last'
  const season = `${i.minutesSeason - 1}-${String(i.minutesSeason % 100).padStart(2, '0')}`
  return `${i.averageMinutes.toFixed(1)} min over ${i.minutesGames} games, ${season}`
}

function GameInjuries({ game, state }: { game: RealGame; state: InjuryState }) {
  if (state.kind === 'loading') return <div className="foot">loading injuries</div>
  if (state.kind === 'error') return <div className="foot"><span className="a">error</span> · could not load injuries</div>

  const { readAt, stale, nbaReportAt, teamNotes, injuries } = state.report
  if (!readAt) return <div className="foot">injuries are not loaded</div>
  // The report only covers today's games, so another date's game has no entry to show.
  const listed = injuries.filter((i) => i.gameId === game.id)
  return (
    <>
      {[game.away, game.home].map(({ abbreviation, name }) => {
        const players = listed.filter((i) => i.team === abbreviation)
        const note = teamNotes.find((t) => t.team === abbreviation)
        return (
          <section className="game-injuries" key={abbreviation} aria-label={`${name} injuries`}>
            <h3>injuries · {name}</h3>
            {note && (
              <div className="kv m">
                {!note.filed && `no nba report yet${note.carriedFrom ? `, showing ${dayText(note.carriedFrom)}` : ''}`}
                {note.unmatched > 0 && ` ${note.unmatched} ${note.unmatched === 1 ? 'name' : 'names'} on the report not matched`}
              </div>
            )}
            {players.map((i) => (
              <div key={i.playerId} className="kv game-injury">
                <Headshot playerId={i.playerId} height={48} />
                <StatusMark status={i.status} />
                <span>{i.name}</span>
                <span className="m">{minutesText(i)}</span>
                <div className="m">nba report{i.carriedFrom && `, ${dayText(i.carriedFrom)}`}{i.reason && ` · ${i.reason}`}</div>
                {/* ESPN's note can lag the official status, so it carries its own date. */}
                {i.note && <div className="m">espn{i.reportedAt && `, ${readAtText(i.reportedAt)}`}: {i.note}</div>}
              </div>
            ))}
            {!players.length && !note && <div className="kv m">none listed</div>}
          </section>
        )
      })}
      <div className="foot">
        {stale && <><span className="a">stale</span> · </>}
        {nbaReportAt && `nba report ${readAtText(nbaReportAt)} · `}espn notes read {readAtText(readAt)}
      </div>
    </>
  )
}

export function RealGamePanel({ game, injuries, live, news }: { game: RealGame; injuries: InjuryState; live: Live; news: NewsState }) {
  // Until this game's first box score arrives, the one held may be another game's.
  const box = live.box?.gameId === game.id ? live.box : null
  const started = box?.box && box.box.state !== 'pre' ? box.box : null
  return (
    <section className="panel" aria-label="selected game">
      <BackBar><span className="m">{started ? started.detail.toLowerCase() : `tip ${tipOf(game)} et`}</span></BackBar>
      <div className="hero">
        <Side side={game.away} score={started?.teams[0].score} />
        <span className="m">at</span>
        <Side side={game.home} score={started?.teams[1].score} />
      </div>
      <BoxScore live={box} lost={live.lost} />
      <GameInjuries game={game} state={injuries} />
      <RelatedNews state={news}
        about={(s) => s.teams.includes(game.away.abbreviation) || s.teams.includes(game.home.abbreviation)} />
      <div className="foot">odds: not loaded</div>
    </section>
  )
}
