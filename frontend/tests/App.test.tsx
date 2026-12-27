// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import App from '../src/App'

vi.mock('../src/api/live', () => ({ useLive: () => ({}) }))
vi.mock('../src/api/players', () => ({
  usePlayers: () => ({
    kind: 'ready',
    roster: { readAt: null, players: [{ id: 1, name: 'Jalen Brunson', team: 'NY' }] },
  }),
}))
// Keep the strip visible on the dashboard regardless of the schedule.
vi.mock('../src/panels/InjuryStrip', () => ({ InjuryStrip: () => <div id="strip" /> }))

// Player and team searches use the whole main area until the user returns home.
it.each([['Brunson', 'player'], ['Knicks', 'team']])('opens %s full width and restores the dashboard', (query, kind) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('fetch', () => new Promise(() => {}))
  const page = document.body.appendChild(document.createElement('div'))
  const root = createRoot(page)
  try {
    act(() => root.render(<App />))
    act(() => page.querySelector<HTMLButtonElement>('.handle')!.click())
    const input = page.querySelector('input')!
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, query)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    act(() => { input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })) })
    expect(page.querySelector(`main > .stack [aria-label="selected ${kind}"]`)).toBeTruthy()
    expect(page.querySelector('aside, #strip')).toBeNull()
    act(() => page.querySelector<HTMLButtonElement>('.back button')!.click())
    expect(page.querySelector('.cols aside')).toBeTruthy()
    expect(page.querySelector('#strip')).toBeTruthy()
  } finally {
    act(() => root.unmount())
    page.remove()
    vi.unstubAllGlobals()
  }
})
