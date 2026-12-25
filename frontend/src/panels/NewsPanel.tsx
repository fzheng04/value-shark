import { Picture } from '../components/Picture'
import { NEWS, NEWS_READ_AT } from '../mock/data'
import { useSelection } from '../selection'

interface Props {
  showAll: boolean
  onToggle: () => void
}

export function NewsPanel({ showAll, onToggle }: Props) {
  const { select } = useSelection()
  const [lead, ...rest] = NEWS
  return (
    <section className="panel">
      <div className="ph">
        <h2>news</h2>
        <span>today's teams first · read {NEWS_READ_AT}</span>
      </div>
      <button type="button" className="story lead" onClick={() => select({ kind: 'story', id: lead.id })}>
        <Picture shapes={lead.picture} viewBox="0 0 320 180" className="art" />
        <span className="lead-text">
          <span className="m">{lead.team} · {lead.age} ago</span>
          <h3>{lead.headline}</h3>
          <span className="summary">{lead.summary}</span>
          <span className="m byline">{lead.author}</span>
        </span>
      </button>
      <div className="grid">
        {rest.slice(0, showAll ? rest.length : 6).map((s) => (
          <button key={s.id} type="button" className="story" onClick={() => select({ kind: 'story', id: s.id })}>
            <Picture shapes={s.picture} viewBox="0 0 320 180" className="art" />
            <h3>{s.headline}</h3>
            <span className="m">{s.team} · {s.age} ago · {s.author}</span>
          </button>
        ))}
      </div>
      <div className="foot">
        <button type="button" className="tx" onClick={onToggle}>{showAll ? 'show fewer' : 'see all news'}</button>
      </div>
    </section>
  )
}
