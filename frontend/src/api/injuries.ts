import { useEffect, useState } from 'react'
import type { RealInjuries } from './types'

export type InjuryState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; report: RealInjuries }

/** Injured regulars playing today, read once when the page opens. */
export function useTodaysInjuries(): InjuryState {
  const [state, setState] = useState<InjuryState>({ kind: 'loading' })
  useEffect(() => {
    const abort = new AbortController()
    fetch('/api/injuries', { signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`injuries: ${response.status}`)
        return response.json() as Promise<RealInjuries>
      })
      .then((report) => setState({ kind: 'ready', report }))
      .catch(() => {
        if (!abort.signal.aborted) setState({ kind: 'error' })
      })
    return () => abort.abort()
  }, [])
  return state
}
