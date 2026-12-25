import type { Story } from '../api/types'
import { BackBar } from '../components/BackBar'
import { Picture } from '../components/Picture'
import { gameOf } from '../lookup'
import { useSelection } from '../selection'

export function ArticlePanel({ story }: { story: Story }) {
  const { select } = useSelection()
  const game = gameOf(story.team)
  return (
    <article className="panel">
      <BackBar><span className="m">{story.team}</span></BackBar>
      <Picture
        shapes={story.picture}
        viewBox="0 0 320 180"
        className="art article-art"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={story.alt}
      />
      <div className="body">
        <h2 className="title">{story.headline}</h2>
        <div className="m source">{story.author} · sample source · {story.age} ago</div>
        {story.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <button type="button" className="tx inline" onClick={() => select({ kind: 'game', id: game.id })}>
          open tonight's game: {game.away} at {game.home}
        </button>
      </div>
    </article>
  )
}
