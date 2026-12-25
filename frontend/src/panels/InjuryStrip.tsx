import { useRef } from 'react'
import type { InjuryState } from '../api/injuries'
import type { RealInjury } from '../api/types'
import { dayText, readAtText, timeText } from '../gameTime'
import { StatusMark } from '../injuryStatus'
import { useSelection } from '../selection'
import { useTicker } from '../useTicker'

/** The row of players. A long one moves, with a second copy following so the loop has no gap. */
function Ticker({ injuries, stale }: { injuries: RealInjury[]; stale: boolean }) {
  const { select } = useSelection()
  const track = useRef<HTMLDivElement>(null)
  const moving = useTicker(track)

  // The second copy is for the eye only: hidden from screen readers and skipped by Tab.
  const players = (copy: boolean) => (
    <div className="set" aria-hidden={copy || undefined}>
      {injuries.map((i) => (
        <button
          key={i.playerId}
          type="button"
          tabIndex={copy ? -1 : undefined}
          title={i.note ?? undefined}
          onClick={() => select({ kind: 'realGame', id: i.gameId })}
        >
          <StatusMark status={i.status} />
          <span className={stale ? 'm' : undefined}>{i.name}</span>
          <span className="m">{i.team}{i.bodyPart && ` · ${i.bodyPart.toLowerCase()}`}{i.carriedFrom && ` · nba ${dayText(i.carriedFrom)}`}</span>
        </button>
      ))}
      {!injuries.length && <span className="note m">none listed</span>}
    </div>
  )

  return (
    <div className="track" ref={track}>
      {players(false)}
      {moving && players(true)}
    </div>
  )
}

function Injuries({ state }: { state: InjuryState }) {
  if (state.kind === 'loading') return <span className="note m">loading injuries</span>
  if (state.kind === 'error') return <span className="note"><span className="a">error</span> · could not load injuries</span>

  const { readAt, stale, scheduleLoaded, nbaReportAt, teamNotes, injuries } = state.report
  if (!readAt) return <span className="note m">injuries are not loaded</span>
  if (!scheduleLoaded) return <span className="note m">today's schedule is not loaded</span>
  const unfiled = teamNotes.filter((t) => !t.filed).map((t) => t.team)
  // Old figures carry their date too, so a time from yesterday cannot pass as today's.
  const updatedAt = nbaReportAt ?? readAt
  return (
    <>
      <Ticker injuries={injuries} stale={stale} />
      <span className="note m">
        {stale && <><span className="a">stale</span> · </>}
        <span title={[`espn read ${readAtText(readAt)}`, unfiled.length ? `no nba report: ${unfiled.join(', ')}` : ''].filter(Boolean).join('. ')}>
          updated {(stale ? readAtText : timeText)(updatedAt)}
        </span>
      </span>
    </>
  )
}

export function InjuryStrip({ state }: { state: InjuryState }) {
  return (
    <section className="panel inj" aria-label="injuries today">
      <Injuries state={state} />
    </section>
  )
}
