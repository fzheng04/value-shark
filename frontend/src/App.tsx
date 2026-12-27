import { useDailyRefresh } from './api/useDailyRefresh'
import { useCallback, useMemo, useState } from 'react'
import { useTodaysGames } from './api/games'
import { useTodaysInjuries } from './api/injuries'
import { useLive } from './api/live'
import { useNews } from './api/news'
import { usePlayers } from './api/players'
import { Header } from './components/Header'
import { GAMES, NEWS, PLAYERS } from './mock/data'
import { ArticlePanel } from './panels/ArticlePanel'
import { GamePanel } from './panels/GamePanel'
import { GamesList } from './panels/GamesList'
import { InjuryStrip } from './panels/InjuryStrip'
import { NewsPanel } from './panels/NewsPanel'
import { PlayerPanel } from './panels/PlayerPanel'
import { RealGamePanel } from './panels/RealGamePanel'
import { RealPlayerPanel } from './panels/RealPlayerPanel'
import { RealTeamPanel } from './panels/RealTeamPanel'
import { TopPlayers } from './panels/TopPlayers'
import { SelectionContext, type Selection } from './selection'
import { Terminal } from './terminal/Terminal'
import './App.css'

function App() {
  const [selection, setSelection] = useState<Selection>(null)
  const [showAllNews, setShowAllNews] = useState(false)

  // Open something in the main column and start reading from its top.
  const select = useCallback((next: Selection) => {
    setSelection(next)
    window.scrollTo(0, 0)
  }, [])
  const shared = useMemo(() => ({ selection, select }), [selection, select])

  const refresh = useDailyRefresh()
  const today = useTodaysGames(refresh)
  const injuries = useTodaysInjuries(refresh)
  const players = usePlayers(refresh)
  const news = useNews(refresh)
  const realGame = selection?.kind === 'realGame' && today.kind === 'ready'
    ? today.slate.games.find((g) => g.id === selection.id) : undefined
  const live = useLive(realGame?.id ?? null)
  const games = today.kind === 'ready' ? today.slate.games : []
  // The live score knows a game is over before the next schedule load does.
  const finished = games.filter((g) => ['STATUS_FINAL', 'STATUS_POSTPONED', 'STATUS_CANCELED'].includes(g.status)
    || live.scores?.games.some((s) => s.gameId === g.id && s.state === 'post')).map((g) => g.id)
  const story = selection?.kind === 'story' ? NEWS.find((s) => s.id === selection.id) : undefined
  const game = selection?.kind === 'game' ? GAMES.find((g) => g.id === selection.id) : undefined
  const player = selection?.kind === 'player' ? PLAYERS.find((p) => p.ticker === selection.id) : undefined
  const fullWidth = Boolean(realGame || game || player || selection?.kind === 'realPlayer' || selection?.kind === 'realTeam')

  return (
    <SelectionContext value={shared}>
      <div className="vs">
        <Header />
        <main className="stack page">
          {!fullWidth && <InjuryStrip state={injuries} games={games} finished={finished} />}
          <div className={fullWidth ? 'stack' : 'cols'}>
            <div className="stack">
              {story ? <ArticlePanel story={story} />
                : realGame ? <RealGamePanel game={realGame} injuries={injuries} live={live} news={news} />
                : game ? <GamePanel game={game} />
                : player ? <PlayerPanel player={player} />
                : selection?.kind === 'realTeam' ? <RealTeamPanel team={selection.id} players={players} today={today} news={news} />
                : selection?.kind === 'realPlayer' ? <RealPlayerPanel id={selection.id} players={players} today={today} news={news} />
                : <NewsPanel state={news} today={today} showAll={showAllNews} onToggle={() => setShowAllNews(!showAllNews)} />}
            </div>
            {!fullWidth && (
              <aside className="stack">
                <GamesList state={today} live={live} />
                <TopPlayers state={today} live={live} />
              </aside>
            )}
          </div>
        </main>
        <Terminal today={today} players={players} />
      </div>
    </SelectionContext>
  )
}

export default App
