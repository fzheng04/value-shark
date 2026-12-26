import { useEffect, useState, type RefObject } from 'react'

/** Slow enough to read a name and click it. */
export const PIXELS_PER_SECOND = 40

/** Where the ticker is after `elapsed` ms, starting over once one whole copy has passed. */
export const advance = (position: number, elapsed: number, copyWidth: number) =>
  (position + (PIXELS_PER_SECOND * elapsed) / 1000) % copyWidth

/** A press that moves less than this is still a click. */
const DRAG_PIXELS = 4

/**
 * Scrolls `track` leftwards while its first child is wider than it is. Returns true when it should,
 * so the caller can add a second copy for a loop with no gap. Holds still under the
 * pointer and during keyboard focus, and can be dragged with the mouse. It moves even when the system asks for reduced motion (the
 * owner's choice).
 */
export function useTicker(track: RefObject<HTMLElement | null>): boolean {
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
    const first = element?.firstElementChild as HTMLElement | null | undefined
    if (!moving || !element || !first) return
    // Touch screens already drag a scrolling box, so only the mouse needs this.
    let press: { x: number; scroll: number } | null = null
    let dragged = false
    const down = (event: PointerEvent) => {
      dragged = false
      if (event.pointerType === 'mouse' && event.button === 0) press = { x: event.clientX, scroll: element.scrollLeft }
    }
    const move = (event: PointerEvent) => {
      // The button can be let go outside the bar before a drag has started.
      if (!press || !(event.buttons & 1)) return
      const distance = event.clientX - press.x
      if (!dragged && Math.abs(distance) < DRAG_PIXELS) return
      // Keep following the mouse if it leaves the bar.
      if (!dragged) element.setPointerCapture(event.pointerId)
      dragged = true
      // Wrap around, so it can be dragged either way without reaching an end.
      const width = first.scrollWidth
      element.scrollLeft = (((press.scroll - distance) % width) + width) % width
    }
    const up = () => { press = null }
    // Letting go after a drag must not open the game under the pointer.
    const click = (event: MouseEvent) => {
      if (!dragged || event.detail === 0) return
      event.preventDefault()
      event.stopPropagation()
    }
    // Stops the browser dragging a headshot away as a picture.
    const picture = (event: DragEvent) => event.preventDefault()
    element.classList.add('draggable')
    element.addEventListener('pointerdown', down)
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerup', up)
    element.addEventListener('pointercancel', up)
    element.addEventListener('click', click, true)
    element.addEventListener('dragstart', picture)
    // scrollLeft is rounded by the browser, so the exact position is kept here.
    let position = element.scrollLeft
    let last: number | undefined
    let frame = requestAnimationFrame(function step(now) {
      // Scrolled by hand since the last frame: carry on from there.
      if (Math.abs(element.scrollLeft - position) > 1) position = element.scrollLeft
      const held = press !== null || element.matches(':hover') || element.querySelector(':focus-visible') !== null
      if (!held && last !== undefined) {
        position = advance(position, Math.min(now - last, 100), first.scrollWidth)
        element.scrollLeft = position
      }
      last = now
      frame = requestAnimationFrame(step)
    })
    return () => {
      cancelAnimationFrame(frame)
      element.classList.remove('draggable')
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerup', up)
      element.removeEventListener('pointercancel', up)
      element.removeEventListener('click', click, true)
      element.removeEventListener('dragstart', picture)
    }
  }, [track, moving])

  return moving
}
