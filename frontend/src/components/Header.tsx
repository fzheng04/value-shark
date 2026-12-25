import { CLOCK, FRESHNESS } from '../mock/data'

export function Header() {
  return (
    <header className="top">
      <h1 className="mark">
        <span aria-hidden="true">sh</span>
        <span className="fin" aria-hidden="true" />
        <span aria-hidden="true">rk</span>
        <span className="sr">Value Shark, today</span>
      </h1>
      <div className="clock">
        <span>{CLOCK}</span>
        <span className="m">{FRESHNESS}</span>
        <span className="st st-q">sample data</span>
      </div>
    </header>
  )
}
