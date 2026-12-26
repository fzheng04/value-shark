import type { SlateState } from '../api/games'
import type { NewsState } from '../api/news'
import type { RealStory } from '../api/types'
import { NewsFoot, NewsRows } from '../components/NewsRows'

interface Props {
  state: NewsState
  today: SlateState
  showAll: boolean
  onToggle: () => void
}

const SHOWN = 7

/** Today's teams first, each group newest first as they arrive. */
function ordered(stories: RealStory[], today: SlateState): RealStory[] {
  const playing = new Set(today.kind === 'ready'
    ? today.slate.games.flatMap((g) => [g.away.abbreviation, g.home.abbreviation]) : [])
  const isToday = (s: RealStory) => s.teams.some((t) => playing.has(t))
  return [...stories.filter(isToday), ...stories.filter((s) => !isToday(s))]
}

export function NewsPanel({ state, today, showAll, onToggle }: Props) {
  const stories = state.kind === 'ready' ? ordered(state.news.items, today) : []
  return (
    <section className="panel">
      <div className="ph">
        <h2>news</h2>
        <span>today's teams first</span>
      </div>
      <NewsRows featured stories={showAll ? stories : stories.slice(0, SHOWN)} />
      {state.kind === 'ready' && state.news.readAt && !stories.length && <div className="foot">no game news</div>}
      {stories.length > SHOWN && (
        <div className="foot">
          <button type="button" className="tx" onClick={onToggle}>{showAll ? 'show fewer' : 'see all news'}</button>
        </div>
      )}
      <NewsFoot state={state} />
    </section>
  )
}
