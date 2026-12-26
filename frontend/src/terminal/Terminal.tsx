import type { SlateState } from '../api/games'
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { SAMPLE_QUESTION } from '../mock/data'
import { useSelection } from '../selection'
import { Answer } from './Answer'
import { run, search, type Entry } from './commands'
import { runEvent, searchEvents } from './events'
import { ResizeBar } from './ResizeBar'
import { StatusMark } from '../injuryStatus'

const DEFAULT_HEIGHT = 250
const SUGGESTIONS = ['SOLANO', 'HBR INJ', 'MARLOW LOG', 'HBR NEWS', `? ${SAMPLE_QUESTION}`]

export function Terminal({ today }: { today: SlateState }) {
  const { select } = useSelection()
  const [open, setOpen] = useState(false)
  const [command, setCommand] = useState('')
  const [log, setLog] = useState<Entry[]>([])
  const [height, setHeight] = useState(DEFAULT_HEIGHT)
  // Commands already run, for the up and down arrows. CLEAR does not empty it.
  const [history, setHistory] = useState<string[]>([])
  // Which history item is in the input; null while typing a new command.
  const [recalled, setRecalled] = useState<number | null>(null)
  const draft = useRef('')
  const output = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const handle = useRef<HTMLButtonElement>(null)

  // "/" opens and closes from anywhere on the page, Escape closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement && e.target.value !== ''
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey) {
        e.preventDefault()
        setOpen((o) => !o)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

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
    setCommand('')
    input.current?.focus({ preventScroll: true })
    if (text.trim().toUpperCase() === 'CLEAR') {
      setLog([])
      return
    }
    const result = runEvent(text, today) ?? run(text)
    setLog((entries) => [...entries, result.entry])
    if (result.selection) select(result.selection)
  }

  const onInputKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      submit(command)
      return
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

  const matches = searchEvents(command, today) ?? search(command)

  return (
    <section className="term" aria-label="terminal">
      {open && <ResizeBar height={height} onResize={setHeight} />}
      <button ref={handle} type="button" className="handle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="s" aria-hidden="true">$</span>
        <span className="name">terminal</span>
        <span className="m hint">search an event, a player or a team, or ask a question</span>
        <span className="m verb"><span className="key">/</span> {open ? 'closes' : 'opens'}</span>
      </button>
      {open && (
        <div>
          <div className="out" ref={output} style={{ height }} aria-live="polite">
            {log.map((entry, i) => (
              <div key={i} className="entry">
                <div><span className="s">$</span> {entry.command}</div>
                {entry.lines.map((line, j) => (
                  <div key={j} className="ln">
                    <span className={line.tone}>{line.text}</span>
                    {line.status && <><StatusMark status={line.status} /><span>{line.after}</span></>}
                  </div>
                ))}
                {entry.answer && <Answer answer={entry.answer} />}
              </div>
            ))}
            {!log.length && (
              <div className="chips">
                {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => submit(s)}>{s}</button>)}
              </div>
            )}
          </div>
          {matches.length > 0 && (
            <div className="hits" aria-label="matches">
              {matches.map((m) => (
                <button key={m.ticker} type="button" onClick={() => submit(m.ticker)}>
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
              placeholder="event, game, player, team, or a question"
              value={command}
              onChange={(e) => { setCommand(e.target.value); setRecalled(null) }}
              onKeyDown={onInputKey}
            />
            <span className="m hint">enter runs · ↑ ↓ history · esc closes</span>
          </div>
        </div>
      )}
    </section>
  )
}
