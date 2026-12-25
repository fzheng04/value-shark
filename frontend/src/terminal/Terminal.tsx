import { useEffect, useRef, useState } from 'react'
import { SAMPLE_QUESTION } from '../mock/data'
import { useSelection } from '../selection'
import { Answer } from './Answer'
import { run, search, type Entry } from './commands'

const SUGGESTIONS = ['SOLANO', 'HBR INJ', 'MARLOW LOG', 'HBR NEWS', `? ${SAMPLE_QUESTION}`]

export function Terminal() {
  const { select } = useSelection()
  const [open, setOpen] = useState(false)
  const [command, setCommand] = useState('')
  const [log, setLog] = useState<Entry[]>([])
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
    const result = run(text)
    setLog((entries) => [...entries, result.entry])
    setCommand('')
    if (result.selection) select(result.selection)
    input.current?.focus({ preventScroll: true })
  }

  const matches = search(command)

  return (
    <section className="term" aria-label="terminal">
      <button ref={handle} type="button" className="handle" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="s" aria-hidden="true">$</span>
        <span className="name">terminal</span>
        <span className="m hint">search a player or team, or ask a question</span>
        <span className="m verb"><span className="key">/</span> {open ? 'closes' : 'opens'}</span>
      </button>
      {open && (
        <div>
          <div className="out" ref={output} aria-live="polite">
            {log.map((entry, i) => (
              <div key={i} className="entry">
                <div><span className="s">$</span> {entry.command}</div>
                {entry.lines.map((line, j) => (
                  <div key={j} className="ln"><span className={line.tone}>{line.text}</span></div>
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
              placeholder="player, team, MARLOW LOG, HBR INJ, or a question"
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') submit(command) }}
            />
            <span className="m hint">enter runs · esc closes</span>
          </div>
        </div>
      )}
    </section>
  )
}
