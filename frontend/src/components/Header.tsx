import { useEffect, useState } from 'react'
import { nowText } from '../gameTime'

/** The date and time on this computer, kept current. */
function useNow(): string {
  const [now, setNow] = useState(() => nowText(new Date()))
  useEffect(() => {
    const timer = setInterval(() => setNow(nowText(new Date())), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}

export function Header() {
  const now = useNow()
  return (
    <header className="top">
      <div className="brand">
        <h1 className="lockup">
          <span className="value" aria-hidden="true">value</span>
          <span className="mark" aria-hidden="true">
            <span>sh</span>
            <span className="fin" />
            <span>rk</span>
          </span>
          <span className="sr">Value Shark, today</span>
        </h1>
        <span className="tagline m">scan. measure. surface.</span>
      </div>
      <div className="clock">
        <span>{now}</span>
      </div>
    </header>
  )
}
