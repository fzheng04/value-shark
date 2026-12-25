import { useRef, useState } from 'react'
import type { InjuryState } from '../api/injuries'
import type { RealInjury } from '../api/types'
import { readAtText } from '../gameTime'
import { statusClass } from '../injuryStatus'
import { useSelection } from '../selection'
import { useTicker } from '../useTicker'

/** The row of players. A long one moves, with a second copy following so the loop has no gap. */
function Ticker({ injuries, stale }: { injuries: RealInjury[]; stale: boolean }) {
  const { select } = useSelection()
  const track = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)
  const moving = useTicker(track, paused)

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
          <span className={statusClass(i.status)}>{i.status.toLowerCase()}</span>
          <span className={stale ? 'm' : undefined}>{i.name}</span>
          <span className="m">{i.team}{i.bodyPart && ` · ${i.bodyPart.toLowerCase()}`}{i.source === 'espn' && ' · espn'}</span>
        </button>
      ))}
      {!injuries.length && <span className="note m">none listed</span>}
    </div>
  )

  return (
    <>
      <div className="track" ref={track}>
        {players(false)}
        {moving && players(true)}
      </div>
      {moving && (
        <button type="button" className="hold" onClick={() => setPaused(!paused)}>
          {paused ? 'play' : 'pause'}
        </button>
      )}
    </>
  )
}

function Injuries({ state }: { state: InjuryState }) {
  if (state.kind === 'loading') return <span className="note m">loading injuries</span>
  if (state.kind === 'error') return <span className="note"><span className="a">error</span> · could not load injuries</span>

  const { readAt, stale, scheduleLoaded, minimumMinutes, nbaReportAt, teamsWithoutReport, injuries } = state.report
  if (!readAt) return <span className="note m">injuries are not loaded</span>
  if (!scheduleLoaded) return <span className="note m">today's schedule is not loaded</span>
  return (
    <>
      <Ticker injuries={injuries} stale={stale} />
      <span className="note m">
        {stale && <><span className="a">stale</span> · </>}
        {minimumMinutes}+ min a game ·{' '}
        <span title={[`espn read ${readAtText(readAt)}`, teamsWithoutReport.length ? `no nba report: ${teamsWithoutReport.join(', ')}` : ''].filter(Boolean).join('. ')}>
          {nbaReportAt ? `nba report ${readAtText(nbaReportAt)}` : `no nba report · espn, read ${readAtText(readAt)}`}
        </span>
      </span>
    </>
  )
}

export function InjuryStrip({ state }: { state: InjuryState }) {
  return (
    <section className="panel inj" aria-label="injuries today">
      <h2>injuries today</h2>
      <Injuries state={state} />
    </section>
  )
}
