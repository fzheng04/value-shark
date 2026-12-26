import { useEffect, useState } from 'react'
import type { RealPlayers } from './types'

export type PlayersState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; roster: RealPlayers }

/** Every rostered player from our backend, read once when the page opens. */
export function usePlayers(): PlayersState {
  const [state, setState] = useState<PlayersState>({ kind: 'loading' })
  useEffect(() => {
    const abort = new AbortController()
    fetch('/api/players', { signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`players: ${response.status}`)
        return response.json() as Promise<RealPlayers>
      })
      .then((roster) => setState({ kind: 'ready', roster }))
      .catch(() => {
        if (!abort.signal.aborted) setState({ kind: 'error' })
      })
    return () => abort.abort()
  }, [])
  return state
}
