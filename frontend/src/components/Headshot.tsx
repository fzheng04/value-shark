import { useState } from 'react'

/** A player's picture, or a plain silhouette when we have none. Pictures are 96 by 70. */
export function Headshot({ playerId, height }: { playerId: number; height: number }) {
  const [missing, setMissing] = useState(false)
  const width = Math.round((height * 96) / 70)
  if (missing) {
    return (
      <svg className="headshot" width={width} height={height} viewBox="0 0 96 70" aria-hidden="true">
        <circle cx="48" cy="28" r="17" fill="var(--vs-rings)" />
        <path d="M16 70c2-17 15-23 32-23s30 6 32 23z" fill="var(--vs-rings)" />
      </svg>
    )
  }
  return (
    <img className="headshot" src={`/api/players/${playerId}/headshot`} alt="" width={width} height={height}
      onError={() => setMissing(true)} />
  )
}
