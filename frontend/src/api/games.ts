import { useEffect, useState } from 'react'
import type { RealSlate } from './types'

export type SlateState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; slate: RealSlate }

/** Today's games from our backend, read once when the page opens. */
export function useTodaysGames(): SlateState {
  const [state, setState] = useState<SlateState>({ kind: 'loading' })
  useEffect(() => {
    const abort = new AbortController()
    fetch('/api/games', { signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`games: ${response.status}`)
        return response.json() as Promise<RealSlate>
      })
      .then((slate) => setState({ kind: 'ready', slate }))
      .catch(() => {
        if (!abort.signal.aborted) setState({ kind: 'error' })
      })
    return () => abort.abort()
  }, [])
  return state
}
