import { createContext, useContext } from 'react'

/** What the main column shows. null is the news feed. */
export type Selection =
  | { kind: 'story'; id: string }
  | { kind: 'game'; id: string }
  | { kind: 'realGame'; id: number }
  | { kind: 'player'; id: string }
  | { kind: 'realPlayer'; id: number }
  | { kind: 'realTeam'; id: string }
  | null

interface SelectionState {
  selection: Selection
  select: (next: Selection) => void
}

export const SelectionContext = createContext<SelectionState | null>(null)

export function useSelection(): SelectionState {
  const state = useContext(SelectionContext)
  if (!state) throw new Error('useSelection needs a SelectionContext provider')
  return state
}
