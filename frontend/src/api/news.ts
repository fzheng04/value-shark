import { useEffect, useState } from 'react'
import type { RealNews } from './types'

export type NewsState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; news: RealNews }

/** Game news from our backend, read once when the page opens. */
export function useNews(): NewsState {
  const [state, setState] = useState<NewsState>({ kind: 'loading' })
  useEffect(() => {
    const abort = new AbortController()
    fetch('/api/news', { signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`news: ${response.status}`)
        return response.json() as Promise<RealNews>
      })
      .then((news) => setState({ kind: 'ready', news }))
      .catch(() => {
        if (!abort.signal.aborted) setState({ kind: 'error' })
      })
    return () => abort.abort()
  }, [])
  return state
}
