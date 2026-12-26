import { Headshot } from './Headshot'
import { useEffect, useState } from 'react'
import { canEmbed, openReader } from './articleReader'
import type { NewsState } from '../api/news'
import type { RealStory } from '../api/types'
import { readAtText } from '../gameTime'
import { RealTeamLogo } from './RealTeamLogo'

/** A story about many teams is about the league, so it gets no logos. */
const LOGOS = 2

function StoryArt({ story }: { story: RealStory }) {
  const [failed, setFailed] = useState(false)
  if (!failed && story.imageUrl?.startsWith('https://a.espncdn.com/photo/')) {
    return <img className="story-art" src={story.imageUrl} alt="" referrerPolicy="no-referrer"
      onError={() => setFailed(true)} />
  }
  const teams = story.teams.length <= LOGOS ? story.teams : []
  const player = story.playerIds.length === 1 ? story.playerIds[0] : null
  return (
    <span className="story-art" aria-hidden="true">
      <svg className="court" viewBox="0 0 320 140" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor">
        <path d="M160 0v140M0 39h56v62H0M320 39h-56v62h56M0 4h30a70 70 0 0 1 0 132H0M320 4h-30a70 70 0 0 0 0 132h30" />
        <circle cx="56" cy="70" r="22" />
        <circle cx="264" cy="70" r="22" />
        <circle cx="160" cy="70" r="36" />
      </svg>
      {player !== null ? <Headshot key={player} playerId={player} height={84} />
        : teams.length ? teams.map((team) => <RealTeamLogo key={team} abbreviation={team} size={teams.length === 2 ? 48 : 80} />)
        : <strong>NBA</strong>}
    </span>
  )
}

const relative = new Intl.RelativeTimeFormat('en')

function age(iso: string, now: number) {
  const minutes = Math.floor((now - Date.parse(iso)) / 60000)
  if (minutes < 0) return readAtText(iso)
  if (!minutes) return 'just now'
  if (minutes < 60) return relative.format(-minutes, 'minute')
  if (minutes < 1440) return relative.format(-Math.floor(minutes / 60), 'hour')
  return relative.format(-Math.floor(minutes / 1440), 'day')
}

export function NewsRows({ stories, featured = false }: { stories: RealStory[]; featured?: boolean }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000)
    return () => window.clearInterval(timer)
  }, [])
  const [embedded, setEmbedded] = useState<string | null>(null)
  const story = stories.find((item) => item.url === embedded)
  return <>
    {story && <section className="article-reader">
      <div>
        <a href={story.url} target="_blank" rel="noreferrer">open original</a>
        <button onClick={() => setEmbedded(null)}>close reader ×</button>
      </div>
      <iframe title={story.headline} src={story.url} referrerPolicy="no-referrer" sandbox="allow-scripts" />
    </section>}
    {stories.length > 0 && <div className={featured ? 'news-front' : 'news-grid'}>
      {stories.map((s, index) => (
        <a key={s.id} className={featured ? 'front-story' : 'news'} href={s.url} target="_blank" rel="noreferrer"
          onClick={(event) => {
            if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
            const url = new URL(event.currentTarget.href)
            if (canEmbed(url)) {
              event.preventDefault()
              setEmbedded(s.url)
            } else if (openReader(url)) {
              event.preventDefault()
            }
          }}>
          <StoryArt key={s.imageUrl} story={s} />
          <span className="story-copy">
            <span className="m">{s.teams.length > 0 && s.teams.length <= LOGOS && s.teams.join(' · ') + ' · '}
              <time dateTime={s.publishedAt} title={readAtText(s.publishedAt)}>{age(s.publishedAt, now)}</time> · ESPN</span>
            <span className="headline">{s.headline}</span>
            {featured && index === 0 && s.summary && <span>{s.summary}</span>}
          </span>
        </a>
      ))}
    </div>}
  </>
}

/** Where the news came from and when, or why there is none. */
export function NewsFoot({ state }: { state: NewsState }) {
  if (state.kind === 'loading') return <div className="foot">loading news</div>
  if (state.kind === 'error') return <div className="foot"><span className="a">error</span> · could not load news</div>
  const { readAt, stale } = state.news
  if (!readAt) return <div className="foot">news is not loaded</div>
  return <div className="foot">{stale && <><span className="a">stale</span> · </>}espn news read {readAtText(readAt)}</div>
}

const SHOWN = 5

/** The newest stories that pass `about`, for a game's or a player's page. */
export function RelatedNews({ state, about }: { state: NewsState; about: (story: RealStory) => boolean }) {
  const stories = state.kind === 'ready' ? state.news.items.filter(about).slice(0, SHOWN) : []
  return (
    <>
      <h3>news</h3>
      <NewsRows stories={stories} />
      {state.kind === 'ready' && state.news.readAt && !stories.length && <div className="kv m">no game news</div>}
      <NewsFoot state={state} />
    </>
  )
}
