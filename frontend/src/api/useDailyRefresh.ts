import { useEffect, useState } from 'react'

const eastern = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

// The job commits games, injuries, averages, news and the official report separately.
// Recheck during its ten-minute timeout, including tabs opened partway through.
function refreshKey() {
  const parts = Object.fromEntries(eastern.formatToParts(new Date()).map(({ type, value }) => [type, value]))
  const minute = Number(parts.hour) * 60 + Number(parts.minute)
  return [parts.year, parts.month, parts.day, Math.min(minute, 11)].join('-')
}

export function useDailyRefresh() {
  const [key, setKey] = useState(refreshKey)
  useEffect(() => {
    let timer: number
    function check() {
      window.clearTimeout(timer)
      setKey(refreshKey())
      timer = window.setTimeout(check, 60_000 - Date.now() % 60_000)
    }
    check()
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pageshow', check)
    }
  }, [])
  return key
}
