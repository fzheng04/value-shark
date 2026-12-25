import { useRef } from 'react'

const MIN_HEIGHT = 80
/** Room kept for the terminal's own rows and a strip of the page. */
const RESERVED = 160
const KEY_STEP = 24

interface Props {
  height: number
  onResize: (height: number) => void
}

/** Top edge of the terminal: drag it, or focus it and use the up and down arrows. */
export function ResizeBar({ height, onResize }: Props) {
  const drag = useRef<{ y: number; height: number } | null>(null)
  const resize = (next: number) =>
    onResize(Math.round(Math.max(MIN_HEIGHT, Math.min(next, window.innerHeight - RESERVED))))
  const stop = () => { drag.current = null }

  return (
    <div
      className="resize"
      role="separator"
      aria-orientation="horizontal"
      aria-label="terminal height"
      aria-valuenow={height}
      aria-valuemin={MIN_HEIGHT}
      tabIndex={0}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        drag.current = { y: e.clientY, height }
      }}
      onPointerMove={(e) => {
        if (drag.current) resize(drag.current.height + drag.current.y - e.clientY)
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
        e.preventDefault()
        resize(height + (e.key === 'ArrowUp' ? KEY_STEP : -KEY_STEP))
      }}
    />
  )
}
