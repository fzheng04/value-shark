// @vitest-environment jsdom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SlateState } from '../../src/api/games'
import type { RealGame } from '../../src/api/types'
import { SelectionContext } from '../../src/selection'
import { Terminal } from '../../src/terminal/Terminal'

const game = (id: number, away: string, home: string): RealGame => ({
  id,
  startTime: '2026-12-26T03:30:00Z',
  timeConfirmed: true,
  status: 'STATUS_SCHEDULED',
  away: { abbreviation: away, name: `${away} team`, record: null },
  home: { abbreviation: home, name: `${home} team`, record: null },
})

const today: SlateState = {
  kind: 'ready',
  slate: { date: '2026-12-25', readAt: '2026-12-25T15:00:00Z', stale: false, games: [game(1, 'DEN', 'GS'), game(2, 'PHI', 'LAL')] },
}

const FIRST = 'EVENT DEN vs GS'
const SECOND = 'EVENT PHI vs LAL'

let root: Root
let page: HTMLElement
const select = vi.fn()

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  select.mockClear()
  page = document.body.appendChild(document.createElement('div'))
  root = createRoot(page)
  act(() => root.render(
    <SelectionContext value={{ selection: null, select }}>
      <Terminal today={today} players={{ kind: 'loading' }} />
    </SelectionContext>,
  ))
  act(() => page.querySelector<HTMLButtonElement>('.handle')!.click())
})

afterEach(() => {
  act(() => root.unmount())
  page.remove()
  vi.unstubAllGlobals()
})

const input = () => page.querySelector('input')!
const picked = () => page.querySelector('.hits [aria-current="true"] .name')?.textContent ?? null

function type(text: string) {
  // React only notices a value set through the element's own setter.
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  act(() => {
    set.call(input(), text)
    input().dispatchEvent(new Event('input', { bubbles: true }))
  })
}

/** Presses a key in the input. false when the terminal kept the browser from acting on it. */
function press(key: string, shiftKey = false): boolean {
  let allowed = true
  act(() => {
    allowed = input().dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }))
  })
  return allowed
}

describe('terminal keys', () => {
  // Tab completes once before returning to normal focus navigation.
  it('fills the first match with Tab, then lets Tab move on', () => {
    type('event')
    expect(press('Tab')).toBe(false)
    expect(input().value).toBe(FIRST)
    expect(press('Tab')).toBe(true)
  })

  // Tab without suggestions and Shift+Tab preserve keyboard navigation.
  it('leaves Tab alone with nothing to fill, and Shift+Tab always', () => {
    expect(press('Tab')).toBe(true)
    type('event')
    expect(press('Tab', true)).toBe(true)
    expect(input().value).toBe('event')
  })

  // Up enters the first suggestion and Down returns to the input.
  it('goes up to the leftmost match and down to the line again', () => {
    type('event')
    press('ArrowDown')
    expect(picked()).toBeNull()
    press('ArrowUp')
    expect(picked()).toBe(FIRST)
    press('ArrowDown')
    expect(picked()).toBeNull()
    expect(input().value).toBe('event')
  })

  // Horizontal navigation wraps between the first and last suggestions.
  it('moves along the matches with left and right, wrapping at both ends', () => {
    type('event')
    press('ArrowUp')
    press('ArrowRight')
    expect(picked()).toBe(SECOND)
    press('ArrowUp')
    expect(picked()).toBe(SECOND)
    press('ArrowRight')
    expect(picked()).toBe(FIRST)
    press('ArrowLeft')
    expect(picked()).toBe(SECOND)
  })

  // Arrow keys move the text cursor until a suggestion is selected.
  it('keeps left and right for the cursor until a match is picked', () => {
    type('event')
    expect(press('ArrowLeft')).toBe(true)
    expect(press('ArrowRight')).toBe(true)
    expect(picked()).toBeNull()
  })

  // Completion and execution both use the highlighted suggestion.
  it('fills or runs the picked match', () => {
    type('event')
    press('ArrowUp')
    press('ArrowRight')
    press('Tab')
    expect(input().value).toBe(SECOND)

    type('event')
    press('ArrowUp')
    press('Enter')
    expect(select).toHaveBeenCalledWith({ kind: 'realGame', id: 1 })
    expect(input().value).toBe('')
  })

  // Suggestions for recalled commands do not trap history navigation.
  it('still recalls history, past commands that have matches of their own', () => {
    for (const command of ['event den', 'event lakers']) {
      type(command)
      press('Enter')
    }
    press('ArrowUp')
    expect(input().value).toBe('event lakers')
    press('ArrowUp')
    expect(input().value).toBe('event den')
    press('ArrowDown')
    press('ArrowDown')
    expect(input().value).toBe('')
  })
})
