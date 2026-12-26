import { describe, expect, it } from 'vitest'
import { advance, PIXELS_PER_SECOND } from '../src/useTicker'

describe('ticker movement', () => {
  // One second advances the strip by the configured pixel distance.
  it('moves at its set speed', () => {
    expect(advance(10, 1000, 500)).toBe(10 + PIXELS_PER_SECOND)
  })

  // Wrapping preserves the distance traveled past the end of the strip.
  it('starts over after one copy', () => {
    expect(advance(490, 1000, 500)).toBe(PIXELS_PER_SECOND - 10)
  })
})
