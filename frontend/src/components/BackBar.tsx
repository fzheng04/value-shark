import type { ReactNode } from 'react'
import { useSelection } from '../selection'

export function BackBar({ children }: { children: ReactNode }) {
  const { select } = useSelection()
  return (
    <div className="back">
      <button type="button" className="tx" onClick={() => select(null)}>← back to news</button>
      {children}
    </div>
  )
}
