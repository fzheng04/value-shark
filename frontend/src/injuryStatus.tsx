// Each status shows as a short letter, coloured by how likely the player is to miss the game.
const MARKS: Record<string, [letter: string, className: string]> = {
  out: ['O', 'st-mark st-out'],
  doubtful: ['D', 'st-mark st-doubtful'],
  questionable: ['Q', 'st-mark st-q'],
  probable: ['P', 'st-mark st-probable'],
  'day-to-day': ['DTD', 'st-mark'],
}

/** A status we have no letter for keeps the source's own word. */
export function StatusMark({ status }: { status: string }) {
  const word = status.toLowerCase()
  const [letter, className] = MARKS[word] ?? [word, 'st-mark']
  return <abbr className={className} title={word}>{letter}</abbr>
}
