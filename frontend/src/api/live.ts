import { useEffect, useState } from 'react'
import type { Leaders, LiveBox, LiveScores } from './types'

export interface Live {
  scores: LiveScores | null
  /** The latest box score received, which may be for a game selected earlier. */
  box: LiveBox | null
  leaders: Leaders | null
  /** True when updates have stopped arriving, so what is held is getting old. */
  lost: boolean
}

/** The backend sends every 5 seconds, so this is three missed sends. */
const SILENCE_MS = 15_000

/** Scores pushed by our backend, with one game's box score when a game is given. */
export function useLive(gameId: number | null): Live {
  const [scores, setScores] = useState<LiveScores | null>(null)
  const [box, setBox] = useState<LiveBox | null>(null)
  const [leaders, setLeaders] = useState<Leaders | null>(null)
  const [lost, setLost] = useState(false)

  useEffect(() => {
    const source = new EventSource(gameId === null ? '/api/live' : `/api/live?game=${gameId}`)
    let timer = 0
    const heard = () => {
      setLost(false)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setLost(true), SILENCE_MS)
    }
    timer = window.setTimeout(() => setLost(true), SILENCE_MS)
    source.addEventListener('scores', (event: MessageEvent<string>) => {
      heard()
      setScores(JSON.parse(event.data) as LiveScores)
    })
    source.addEventListener('leaders', (event: MessageEvent<string>) => {
      heard()
      setLeaders(JSON.parse(event.data) as Leaders)
    })
    source.addEventListener('box', (event: MessageEvent<string>) => {
      heard()
      setBox(JSON.parse(event.data) as LiveBox)
    })
    // The browser reconnects by itself.
    source.onerror = () => setLost(true)
    return () => {
      window.clearTimeout(timer)
      source.close()
    }
  }, [gameId])

  return { scores, box, leaders, lost }
}
