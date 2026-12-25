import type { Story } from '../api/types'
import { useSelection } from '../selection'

export function StoryRows({ stories }: { stories: Story[] }) {
  const { select } = useSelection()
  return stories.map((s) => (
    <button key={s.id} type="button" className="kv" onClick={() => select({ kind: 'story', id: s.id })}>
      <span>{s.headline}</span>
      <span className="m">{s.age}</span>
    </button>
  ))
}
