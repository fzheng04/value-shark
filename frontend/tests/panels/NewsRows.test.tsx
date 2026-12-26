// @vitest-environment jsdom
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'
import { NewsRows } from '../../src/components/NewsRows'

// Only ESPN photos load and a failed request restores local artwork.
it('uses ESPN photos and falls back for failed, missing and off-host images', () => {
  const host = document.createElement('div')
  const root = createRoot(host)
  const stories = ['https://a.espncdn.com/photo/example.jpg', null, 'https://example.org/image.jpg']
    .map((imageUrl, id) => ({
      id, imageUrl, headline: 'Headline', summary: 'Summary', teams: [], playerIds: [],
      url: 'https://www.espn.com/', publishedAt: '2026-12-25T15:00:00Z',
    }))
  flushSync(() => root.render(<NewsRows stories={stories} featured />))
  try {
    expect(host.querySelectorAll('img')).toHaveLength(1)
    expect(host.querySelectorAll('.court')).toHaveLength(2)
    expect(host.textContent?.match(/Summary/g)).toHaveLength(1)
    const photo = host.querySelector('img')!
    expect(photo.src).toBe(stories[0].imageUrl)
    flushSync(() => photo.dispatchEvent(new Event('error')))
    expect(host.querySelectorAll('.court')).toHaveLength(3)
  } finally {
    root.unmount()
  }
})
