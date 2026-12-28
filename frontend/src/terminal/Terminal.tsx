import type { SlateState } from '../api/games'
import type { PlayersState } from '../api/players'
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useSelection } from '../selection'
import { Answer } from './Answer'
import { run, search, type Entry } from './commands'
import { gameLogCommand } from './gameLog'
import { runHelp, searchHelp } from './help'
import { runEvent, searchEvents } from './events'
import { runPlayer, searchPlayers } from './players'
import { runTeam, searchTeams } from './teams'
import { ResizeBar } from './ResizeBar'
import { StatusMark } from '../injuryStatus'

const DEFAULT_HEIGHT = 250

export function Terminal({ today, players }: { today: SlateState; players: PlayersState }) {
  const { selection, select } = useSelection()
  const [open, setOpen] = useState(false)
  const [command, setCommand] = useState('')
  const [log, setLog] = useState<Entry[]>([])
  const [height, setHeight] = useState(DEFAULT_HEIGHT)
  // Commands already run, for the up and down arrows. CLEAR does not empty it.
  const [history, setHistory] = useState<string[]>([])
  // Which history item is in the input; null while typing a new command.
  const [recalled, setRecalled] = useState<number | null>(null)
  // Which match the arrows are on; null until they are used.
  const [picked, setPicked] = useState<number | null>(null)
  const draft = useRef('')
  const output = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const handle = useRef<HTMLButtonElement>(null)

  // "/" opens and closes from anywhere on the page, Escape closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (selection && e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey
        && !e.isComposing && !e.defaultPrevented && !e.repeat) {
        const target = e.target
        if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'))) return
        select(null)
      }
      const typing = e.target instanceof HTMLInputElement && e.target.value !== ''
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        setOpen((o) => !o)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selection, select])

  const wasOpen = useRef(open)
  useEffect(() => {
    if (open && !wasOpen.current) input.current?.focus({ preventScroll: true })
    // Closing removes the input, so keep keyboard focus on the terminal.
    if (!open && wasOpen.current && document.activeElement === document.body) handle.current?.focus({ preventScroll: true })
    wasOpen.current = open
  }, [open])

  useEffect(() => {
    if (output.current) output.current.scrollTop = output.current.scrollHeight
  }, [log, open])

  const submit = (text: string) => {
    if (!text.trim()) return
    setHistory((past) => [...past, text.trim()])
    setRecalled(null)
    setPicked(null)
    setCommand('')
    input.current?.focus({ preventScroll: true })
    if (text.trim().toUpperCase() === 'CLEAR') {
      setLog([])
      return
    }
    const help = runHelp(text)
    if (help) {
      setLog((entries) => [...entries, help])
      return
    }
    const request = gameLogCommand(text, selection, players)
    if (request) {
      const { entry, load } = request
      setLog((entries) => [...entries, entry])
      // Replace only this pending entry, even if another command or CLEAR ran meanwhile.
      if (load) void load().then((lines) => {
        setLog((entries) => entries.map((item) => item === entry ? { ...entry, lines } : item))
      })
      return
    }
    const result = runEvent(text, today) ?? runTeam(text, searchPlayers(text, players)) ?? runPlayer(text, players) ?? run(text)
    setLog((entries) => [...entries, result.entry])
    if (result.selection) select(result.selection)
  }

  const named = [...searchTeams(command), ...searchPlayers(command, players)].slice(0, 5)
  const matches = searchHelp(command) ?? searchEvents(command, today) ?? (named.length ? named : search(command))
  // The list can shrink under the arrows when data arrives.
  const on = picked !== null && picked < matches.length ? picked : null

  const onInputKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      submit(on === null ? command : matches[on].ticker)
      return
    }
    if (e.key === 'Tab') {
      // Once the line already says it, Tab moves focus as usual.
      const fill = matches[on ?? 0]?.ticker
      if (e.shiftKey || !fill || fill === command) return
      e.preventDefault()
      setCommand(fill)
      setRecalled(null)
      setPicked(null)
      return
    }
    // Up goes from the line to the matches and down comes back, unless they are going through history.
    // The matches sit in a row, so left and right move along it.
    if (matches.length && recalled === null) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault()
        setPicked(e.key === 'ArrowDown' ? null : (on ?? 0))
        return
      }
      if (on !== null && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault()
        setPicked((on + (e.key === 'ArrowRight' ? 1 : matches.length - 1)) % matches.length)
        return
      }
    }
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    if (e.key === 'ArrowUp') {
      if (!history.length) return
      if (recalled === null) draft.current = command
      const next = recalled === null ? history.length - 1 : Math.max(0, recalled - 1)
      setRecalled(next)
      setCommand(history[next])
    } else if (recalled !== null) {
      // Past the newest command, bring back what was being typed.
      const next = recalled + 1 < history.length ? recalled + 1 : null
      setRecalled(next)
      setCommand(next === null ? draft.current : history[next])
    }
  }

  return (
    <section className="term" aria-label="terminal">
      {open && <ResizeBar height={height} onResize={setHeight} />}
      <button ref={handle} type="button" className="handle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="s" aria-hidden="true">$</span>
        <span className="name">terminal</span>
        <span className="m hint">search an event, player or team · type HELP for commands</span>
        <span className="m verb"><span className="key">/</span> {open ? 'closes' : 'opens'}</span>
      </button>
      {open && (
        <div>
          <div className="out" ref={output} style={{ height }} aria-live="polite">
            {log.map((entry, i) => (
              <div key={i} className="entry">
                <div><span className="s">$</span> {entry.command}</div>
                {entry.lines.map((line, j) => (
                  <div key={j} className={line.tabular ? 'ln tabular' : 'ln'}>
                    <span className={line.tone}>{line.text}</span>
                    {line.status && <><StatusMark status={line.status} /><span>{line.after}</span></>}
                  </div>
                ))}
                {entry.answer && <Answer answer={entry.answer} />}
              </div>
            ))}
          </div>
          {matches.length > 0 && (
            <div className="hits" aria-label="matches">
              {matches.map((m, i) => (
                <button key={m.ticker} type="button" className={i === on ? 'on' : undefined} aria-current={i === on || undefined} onClick={() => submit(m.ticker)}>
                  <span className="name">{m.ticker}</span>
                  <span className="m">{m.detail}</span>
                </button>
              ))}
            </div>
          )}
          <div className="in">
            <span className="s" aria-hidden="true">$</span>
            <input
              ref={input}
              type="text"
              aria-label="terminal command"
              placeholder="player, team, EVENT or HELP"
              value={command}
              onChange={(e) => { setCommand(e.target.value); setRecalled(null); setPicked(null) }}
              onKeyDown={onInputKey}
            />
            <span className="m hint">enter runs · tab fills · ↑ matches or history · ↓ back · esc closes</span>
          </div>
        </div>
      )}
    </section>
  )
}
