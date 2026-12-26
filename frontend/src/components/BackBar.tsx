import type { ReactNode } from 'react'
import { useSelection } from '../selection'

export function BackBar({ children }: { children: ReactNode }) {
  const { select } = useSelection()
  return (
    <div className="back">
      <button type="button" className="tx" aria-keyshortcuts="H" onClick={() => select(null)}>
        ← back to home <span className="key" aria-hidden="true">H</span>
      </button>
      {children}
    </div>
  )
}
