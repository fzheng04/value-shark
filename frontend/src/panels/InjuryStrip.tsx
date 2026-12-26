import { Fragment, useRef } from 'react'
import type { InjuryState } from '../api/injuries'
import type { RealGame, RealInjury } from '../api/types'
import { Headshot } from '../components/Headshot'
import { dayText, readAtText, timeText, tipOf } from '../gameTime'
import { StatusMark } from '../injuryStatus'
import { useSelection } from '../selection'
import { useTicker } from '../useTicker'

interface Group {
  gameId: number
  /** Such as "PHI @ LAL". */
  label: string
  tip: string | null
  players: RealInjury[]
}

/** Players by game, earliest tip first, keeping the order they came in within each. */
function byGame(injuries: RealInjury[], games: RealGame[]): Group[] {
  const players = new Map<number, RealInjury[]>()
  for (const i of injuries) players.set(i.gameId, [...(players.get(i.gameId) ?? []), i])
  const known = games.filter((g) => players.has(g.id)).map((g) => ({
    gameId: g.id, label: `${g.away.abbreviation} @ ${g.home.abbreviation}`, tip: tipOf(g), players: players.get(g.id)!,
  }))
  // Without the schedule we cannot say who is at home, so the teams are only named.
  const unknown = [...players].filter(([id]) => !games.some((g) => g.id === id)).map(([gameId, list]) => ({
    gameId, label: [...new Set(list.map((i) => i.team))].join(' · '), tip: null, players: list,
  }))
  return [...known, ...unknown]
}

/** The row of players. A long one moves, with a second copy following so the loop has no gap. */
function Ticker({ groups, stale }: { groups: Group[]; stale: boolean }) {
  const { select } = useSelection()
  const track = useRef<HTMLDivElement>(null)
  const moving = useTicker(track)

  // The second copy is for the eye only: hidden from screen readers and skipped by Tab.
  const players = (copy: boolean) => (
    <div className="set" aria-hidden={copy || undefined}>
      {groups.map((g) => (
        <Fragment key={g.gameId}>
          <button type="button" className="matchup" tabIndex={copy ? -1 : undefined}
            onClick={() => select({ kind: 'realGame', id: g.gameId })}>
            <span>{g.label}</span>
            {g.tip && <span className="m">{g.tip}</span>}
          </button>
        {g.players.map((i) => (
          <button
            key={i.playerId}
            type="button"
            tabIndex={copy ? -1 : undefined}
            title={i.note ?? undefined}
            onClick={() => select({ kind: 'realGame', id: g.gameId })}
          >
            <span className="face">
              <Headshot playerId={i.playerId} height={40} />
              <StatusMark status={i.status} />
            </span>
            <span className="who">
              <span className={stale ? 'm' : undefined}>{i.name}</span>
              <span className="m">{i.team}{i.bodyPart && ` · ${i.bodyPart.toLowerCase()}`}{i.carriedFrom && ` · nba ${dayText(i.carriedFrom)}`}</span>
            </span>
          </button>
        ))}
        </Fragment>
      ))}
      {!groups.length && <span className="note m">none listed</span>}
    </div>
  )

  return (
    <div className="track" ref={track}>
      {players(false)}
      {moving && players(true)}
    </div>
  )
}

function Injuries({ state, games, finished }: { state: InjuryState; games: RealGame[]; finished: number[] }) {
  if (state.kind === 'loading') return <span className="note m">loading injuries</span>
  if (state.kind === 'error') return <span className="note"><span className="a">error</span> · could not load injuries</span>

  const { readAt, stale, scheduleLoaded, nbaReportAt, teamNotes, injuries } = state.report
  if (!readAt) return <span className="note m">injuries are not loaded</span>
  if (!scheduleLoaded) return <span className="note m">today's schedule is not loaded</span>
  const unfiled = teamNotes.filter((t) => !t.filed).map((t) => t.team)
  // Old figures carry their date too, so a time from yesterday cannot pass as today's.
  const updatedAt = nbaReportAt ?? readAt
  // A finished game's injuries no longer matter. Its own panel still lists them.
  const current = injuries.filter((i) => !finished.includes(i.gameId))
  return (
    <>
      <Ticker groups={byGame(current, games)} stale={stale} />
      <span className="note report m" title={[`espn read ${readAtText(readAt)}`, unfiled.length ? `no nba report: ${unfiled.join(', ')}` : ''].filter(Boolean).join('. ')}>
        <span className="title">injury report</span>
        <span>
          {stale && <><span className="a">stale</span> · </>}
          updated {(stale ? readAtText : timeText)(updatedAt)}
        </span>
      </span>
    </>
  )
}

interface Props {
  state: InjuryState
  games: RealGame[]
  /** Ids of games that are over, postponed or cancelled. */
  finished?: number[]
}

export function InjuryStrip({ state, games, finished = [] }: Props) {
  // With nothing left to play the strip goes, but never while it has a problem to show.
  const allDone = state.kind === 'ready' && state.report.readAt !== null && state.report.scheduleLoaded
    && games.length > 0 && games.every((g) => finished.includes(g.id))
  if (allDone) return null
  return (
    <section className="panel inj" aria-label="injuries today">
      <Injuries state={state} games={games} finished={finished} />
    </section>
  )
}
