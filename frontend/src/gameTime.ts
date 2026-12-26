import type { RealGame } from './api/types'

const clock = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', hourCycle: 'h12',
})

const day = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' })

/** Such as "7:30 pm". */
const clockText = (at: Date) => clock.format(at).toLowerCase().replace(/\s/g, ' ')

/** Tip time in US Eastern, or why there is none to show. */
export function tipOf(game: RealGame): string {
  if (game.status === 'STATUS_POSTPONED') return 'ppd'
  if (game.status === 'STATUS_CANCELED') return 'off'
  if (!game.timeConfirmed) return 'tbd'
  return clockText(new Date(game.startTime))
}

/** A time of day alone, such as "2:04 am et". */
export const timeText = (iso: string) => `${clockText(new Date(iso))} et`

const seconds = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit', second: '2-digit', hourCycle: 'h12',
})

/** A time of day to the second, such as "8:04:05 pm et". */
export const clockSecondsText = (iso: string) => `${seconds.format(new Date(iso)).toLowerCase().replace(/\s/g, ' ')} et`

/** When something was read, such as "dec 25 2:04 am et". */
export function readAtText(iso: string): string {
  const at = new Date(iso)
  return `${day.format(at).toLowerCase()} ${clockText(at)} et`
}

/** A date without a time, such as "dec 23" for "2026-12-23". */
export const dayText = (date: string) => day.format(new Date(`${date}T12:00:00Z`)).toLowerCase()

/** The reader's own date and time, such as "fri dec 25 · 6:04 pm". The other times here are US Eastern. */
export function nowText(at: Date): string {
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-US', options).format(at).toLowerCase()
  const date = `${part({ weekday: 'short' })} ${part({ month: 'short', day: 'numeric' })}`
  return `${date} · ${part({ hour: 'numeric', minute: '2-digit', hourCycle: 'h12' }).replace(/\s/g, ' ')}`
}
