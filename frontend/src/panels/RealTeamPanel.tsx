import type { SlateState } from '../api/games'
import type { NewsState } from '../api/news'
import type { PlayersState } from '../api/players'
import { BackBar } from '../components/BackBar'
import { RelatedNews } from '../components/NewsRows'
import { RealTeamLogo } from '../components/RealTeamLogo'
import { useSelection } from '../selection'
import { teamNames } from '../terminal/teams'
import { TodaysGame } from './RealPlayerPanel'

interface Props {
  team: string
  players: PlayersState
  today: SlateState
  news: NewsState
}

export function RealTeamPanel({ team, players, today, news }: Props) {
  const { select } = useSelection()
  const roster = players.kind === 'ready' ? players.roster.players.filter((p) => p.team === team) : []
  return (
    <section className="panel" aria-label="selected team">
      <BackBar>{team}</BackBar>
      <div className="hero">
        <div className="side wide">
          <RealTeamLogo abbreviation={team} size={64} />
          <div className="h">{teamNames[team]}</div>
        </div>
      </div>
      <TodaysGame team={team} today={today} />
      <div className="foot">roster</div>
      {roster.length === 0 && (
        <div className="kv m">
          {players.kind === 'loading' ? 'loading roster' : players.kind === 'error'
            ? <span className="a">error · could not load roster</span> : 'no players listed'}
        </div>
      )}
      {roster.map((p) => (
        <button key={p.id} type="button" className="kv" onClick={() => select({ kind: 'realPlayer', id: p.id })}>
          {p.name}
          <span className="m">{[p.position, p.jersey && '#' + p.jersey].filter(Boolean).join(' · ')}</span>
        </button>
      ))}
      <RelatedNews state={news} about={(story) => story.teams.includes(team)} />
    </section>
  )
}
