import { useEffect, useState, type RefObject } from 'react'

/** Slow enough to read a name and click it. */
export const PIXELS_PER_SECOND = 30

/** Where the ticker is after `elapsed` ms, starting over once one whole copy has passed. */
export const advance = (position: number, elapsed: number, copyWidth: number) =>
  (position + (PIXELS_PER_SECOND * elapsed) / 1000) % copyWidth

/**
 * Scrolls `track` leftwards while its first child is wider than it is. Returns true when it should,
 * so the caller can add a second copy for a loop with no gap. Holds still while `paused`, under the
 * pointer and during keyboard focus. It moves even when the system asks for reduced motion (the
 * owner's choice), which is why the caller has to offer a pause.
 */
export function useTicker(track: RefObject<HTMLElement | null>, paused: boolean): boolean {
  const [moving, setMoving] = useState(false)

  useEffect(() => {
    const element = track.current
    const first = element?.firstElementChild
    if (!element || !first) return
    const measure = () => setMoving(first.scrollWidth > element.clientWidth)
    const sizes = new ResizeObserver(measure)
    sizes.observe(element)
    sizes.observe(first)
    return () => sizes.disconnect()
  }, [track])

  useEffect(() => {
    const element = track.current
    const first = element?.firstElementChild
    if (!moving || paused || !element || !first) return
    // scrollLeft is rounded by the browser, so the exact position is kept here.
    let position = element.scrollLeft
    let last: number | undefined
    let frame = requestAnimationFrame(function step(now) {
      // Scrolled by hand since the last frame: carry on from there.
      if (Math.abs(element.scrollLeft - position) > 1) position = element.scrollLeft
      const held = element.matches(':hover') || element.querySelector(':focus-visible') !== null
      if (!held && last !== undefined) {
        position = advance(position, Math.min(now - last, 100), first.scrollWidth)
        element.scrollLeft = position
      }
      last = now
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [track, moving, paused])

  return moving
}
