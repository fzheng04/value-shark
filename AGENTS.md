# Value Shark

A Bloomberg-terminal-inspired research platform for sports betting, basketball (NBA) first. A "ticker" is a player or a team. Selecting one updates every panel: odds by sportsbook, line movement, game log and splits, news and injuries. A chatbot answers questions such as "What does Brunson average at home when KAT is out?"

It is for research only. It does not take or place bets.

**Status: "today's games" and "injuries today" are real** (ESPN → `ingest/` → PostgreSQL → `GET /api/games` and `GET /api/injuries` → side panel, injury strip and game view). Statuses come only from the official NBA injury report; a team that has not filed today's shows the last one it filed, marked with its date. Notes and body parts are ESPN's. The strip groups injured players on teams playing today by game, earliest tip first; within a game, out first, then doubtful, questionable and probable, by minutes within each. A game that is final, postponed or cancelled drops off the strip (its game view still lists its injuries), and once all of today's games have, the strip is hidden: the one exception to every panel having an empty state. Opening an event, player or team fills the main area and hides both the injury strip and the games and top players sidebar. The shared “back to home” button shows a boxed H shortcut like the terminal’s slash key. Pressing H outside text fields restores the dashboard. The game view groups injuries and report notes by team, away first, with an empty state for each team. Injury rows align across teams even without ESPN notes. Below 960px of panel width, details stack beneath the player name. Every other injured player is listed; minutes per game (regular season; last season's average until a player has played this one) only set the order. The `player` table holds every team's roster (team, position, jersey), and the view `player_status` adds each player's status from their team's last filed report; the leaderboard is what reads rosters. **Scores and box scores are live** for NBA: the backend's `live` feature polls ESPN every 5 seconds, only while a page is open (box scores for games on screen every 5 seconds, and for every other started game every 15, or every 10 minutes once final), keeps the latest copy in memory (nothing is stored) and pushes it over `GET /api/live` (Server-Sent Events). **"Top players today" is real:** the 6 best by points + rebounds + assists. A player yet to play ranks on their season average (`player_average`, loaded by `python -m ingest`, games before today; last season's until they have played), one playing or finished on today's figures. Players ruled out are left off. **The news is real:** `ingest.news` reads ESPN's league feed with each ingest run and keeps previews, plus headlines and stories matching a word list for availability, lineups, minutes and roster moves (video, recaps and premium items are dropped; the list will miss some). Stored for 7 days, served by `GET /api/news`, and shown on the main page (today's teams first), game pages and player pages, matched on ESPN's tags. After filtering, ingest reads Open Graph metadata from public www.espn.com NBA story pages only, without following redirects. It prefers the page title, description, same-story canonical link and ESPN photo URL, falling back to the feed field by field. Only preview metadata is cached inside ingest (six hours for successful reads, one hour for misses). Each story stores a headline, summary, ESPN link and optional image URL. No article body or photo files are stored by the app. The homepage shows one lead story with a summary and six smaller cards in three columns, expandable to all stories. Game and player pages keep compact cards. For private use, the browser may load header photos directly from https://a.espncdn.com/photo/ without a referrer. Missing or failed photos fall back to a single tagged player's headshot, team logos or a court graphic. It is stale after 12 hours. News links request a reusable reading window, falling back to a normal link if blocked. Only publisher-approved HTTPS paths in frontend/src/components/articleReader.ts may open in a sandboxed inline reader. The list is empty, so ESPN opens externally. The rest of the main page still runs on invented sample data (`frontend/src/mock/`). The whole app runs with `docker compose up -d --build` at http://localhost:8082 (PostgreSQL, backend, the built page behind nginx, and ingest on its own schedule in `ingest/schedule.sh`). **The backend is run only through Docker Compose** (the owner's choice), not with `./mvnw spring-boot:run`. The data is in Docker's volume, published on port 5434; the PostgreSQL installed on the PC (5432) holds an old copy that nothing updates. The ingest container refreshes games, injuries, season averages, game logs and news at midnight Eastern and every half hour from 10 am to 11:30 pm. It catches a missed day change on wake. Rosters run at 10:15 am. Open pages refresh their daily data at midnight and every minute through 12:11 am Eastern as the job completes, and check the date when a tab wakes. Ingest's cron jobs were removed. Redis is not used yet (compose profile `redis`). The rest of the layout and commands below are the plan. When you create or change a piece, correct this file in the same change.

Product brief: https://claude.ai/artifact/GjYBAEPRxhx3Vw4UQ15o1G. Where it differs from this file on technology (it still says SQLite), this file wins.

## Hard rules

1. **No paid APIs, tools or services.** Ask before adding anything that needs a card or could start charging.
2. **The chatbot never calculates or recalls a number.** The model only turns a question into a structured query. Our code runs it and formats the answer.
3. **Never invent data.** If a source is missing or stale, show that. No placeholder odds or stats outside tests, except the UI sample data in `frontend/src/mock/` (not labelled on screen, by the owner's choice), which goes when the backend is connected.
4. **Secrets stay in `.env`,** which is gitignored. Never log, print or commit an API key. The browser never sees one.
5. **Private use only for now.** ESPN and NBA data are not cleared for a published betting product. Publishing needs a data licensing check first.

## Stack

| Layer | Choice | Status |
|---|---|---|
| Frontend | React 19, TypeScript (strict) | Decided |
| Backend | Java 25, Spring Boot 4.2, layered and object-oriented | Decided (versions proposed) |
| Database | PostgreSQL 18 | Decided (version proposed) |
| Cache | Redis 8 | Decided (version proposed) |
| Packaging | Docker, Docker Compose | Decided |
| Serving the built page | nginx, which also passes `/api` to the backend | Decided |
| Hosting | AWS EC2, after it works locally | Decided, see Deployment |
| Stats, injuries | `sportsdataverse` 0.2.0 (Python) | Decided, tested |
| Odds | PropLine free plan | Decided, **not tested** |
| Chatbot model | Ollama, starting with `qwen3:8b` (`qwen3:4b` on a weak PC) | Decided, hardware unknown |
| Stats ingestion | Small Python job writing to PostgreSQL | Proposed |
| Build tools | Vite, Maven wrapper | Proposed |
| Chatbot client | Spring AI 2.1 Ollama starter | Proposed |
| Schema migrations | Flyway | Decided |
| Server data in UI | TanStack Query | Proposed |
| Charts | TradingView Lightweight Charts | Proposed |
| Live updates | Server-Sent Events | Decided |
| Tests | JUnit, Testcontainers, Vitest, pytest | Decided |
| Python to PostgreSQL | psycopg 3 | Decided |
| Load tests | k6 | Proposed |
| CI | GitHub Actions | Decided |

"Proposed" means the owner has not approved it. Confirm before the first use, then update the table.

## Layout

```
frontend/            React app
backend/             Spring Boot app, owns the database schema
ingest/              Python job: sportsdataverse to PostgreSQL
scripts/             One-off source checks (copy in from the project files)
docker-compose.yml   PostgreSQL, backend, frontend, ingest, and Redis behind a profile
.env.example         Variable names only, no values
```

## Data flow

```
sportsdataverse -> ingest (Python) ---> PostgreSQL <-> backend (Java) <-> Redis
PropLine --------> backend scheduler -> PostgreSQL        |
Ollama (local) <------------------------------------------+--> frontend
ESPN ------------> backend live poller (memory only) --------> frontend (SSE)
```

- `sportsdataverse` as we tested it is a Python package, which is why ingestion is separate from the Java backend.
- The frontend calls only our backend for data. News photos are the direct image exception described above.
- Page requests read from Redis or PostgreSQL. Only the ingest job, the scheduler and the live poller call stats and odds sources.
- Ollama runs on the owner's PC outside Docker. Containers reach it at `host.docker.internal:11434`, set by `OLLAMA_BASE_URL`.

## Backend

Package by feature (`player`, `team`, `odds`, `injury`, `news`, `chat`, `live`), with the same layers in each:

- **Controller:** HTTP and validation only. Returns DTOs, never entities.
- **Service:** business rules and transactions. No SQL or HTTP details.
- **Repository:** database access only.
- **Client:** one interface per outside source, such as `OddsProvider` with a `PropLineOddsProvider`. Swapping a source must not touch services.

Use constructor injection, records for DTOs, and `BigDecimal` for lines and prices. Every schema change is a new migration. Never edit one that has been applied.

## Frontend

- Panels read the selected ticker from one shared place and update together.
- Keep API types in one module that matches the backend DTOs. No `any`.
- Every odds value shows its sportsbook and age. Every panel has loading, empty, stale and error states.
- Design for a dense desktop screen and keyboard use first. The command bar takes a ticker plus an optional function, such as `BRUNSON`, `NYK INJ` or `BRUNSON PTS LINE`.

## Design system

Source of truth: the page "Value Shark Design System" in https://claude.ai/artifact/5gcJwR2gZuhucxuGbdr5Tz. Read it before building or restyling UI. Its players, books and figures are invented; never copy them into the app.

Define these once as CSS variables and use no other colours. The exceptions are the three injury status colours below the table the ESPN article photos, the full-colour team logos in `frontend/src/assets/logos/` (from ESPN, trademarks of the NBA and its teams, private use only) and the player headshots (ESPN's, private use only; `ingest.roster` saves them to the gitignored `ingest/headshots/`, the backend serves them at `/api/players/{id}/headshot`, and a player without one gets a plain silhouette, never another picture):

| Token | Value | Use |
|---|---|---|
| `--ground` | `#0a0f12` | Page and panels. Dark only |
| `--ink` | `#e6eef0` | Text, chart lines |
| `--signal` | `#5cd6e6` | Main action, focus, selected book, best price, the key figure. Use sparingly |
| `--rings` | `#1f3138` | 1px borders, gridlines, hovered or selected row fill |
| `--muted` | `#86979c` | Labels, captions, units. Not on a `--rings` fill, where it is too faint |
| `--alert` | `#ff5a4d` | Out, stale, error. Always with the word, except an out player's status, which is the letter O |

- **Injury status:** a coloured letter with the full word on hover, never the word itself: O `--alert`, D `--doubtful` `#ff9f43`, Q `--questionable` `#f2d14a`, P `--probable` `#5fd38a`. `Day-To-Day` is DTD in `--muted`; any other status keeps the source's word in `--muted`. Use these three colours for injury status only.

- **Type:** IBM Plex Mono only, weights 400, 500 and 600, except the injury status marks, which are Arial (else Helvetica or sans-serif) so that O reads as a letter. Data is 13px with `tabular-nums`. Nothing under 12px.
- **Shape:** square corners, hairline borders, no shadows. 8px between panels, 12px inside them.
- **Direction:** ▲ and ▼ only say which way a line moved, and stay in ink. Never colour a move green or red as good or bad.
- **Odds value:** line, over, under, sportsbook, age. Mark "best" only among fresh prices at the same line.
- **Stale:** muted figures plus "stale" and the last read time. Proposed threshold: two missed polls.
- **Tables:** numbers right, words left, no stripes. Every average sits beside its number of games.
- **Line movement:** one row per sportsbook on a shared scale, drawn as steps. Break the line where nothing was recorded and end it at the last read. Provide a table view and a keyboard way to read values.
- **Chatbot answer, in order:** figure, games counted, comparison, filters as tags, game list.
- Whenever you add, change or remove a terminal command, update the `HELP` menu and any affected topics, examples and autocomplete suggestions in `frontend/src/terminal/help.ts` in the same change. Use `<player>` and `<team>` placeholders in help examples.
- `<player> HIT 10 PTS > 24.5` or `HIT PRA >= 30` on a player page shows the percentage and fraction of qualifying games in the last N regular-season appearances before today (default 5). Compare one numeric stat with `>`, `<`, `>=`, `<=` or `=`. Exclude and report missing values. See `HELP HIT`.
- Add `VS <team>` after stats or the HIT threshold and before an optional venue on player or team LOG and player AVG or HIT. Resolve codes, aliases, cities and names to ESPN codes. `GET /api/log` applies optional `opponent=BOS` and venue together before limiting games.
- Append `HOME` or `AWAY` to player or team `LOG`, player `AVG` or player `HIT`. `GET /api/log` filters by optional `venue=HOME` or `venue=AWAY` before limiting results. Without it, both venues count.
- **Commands:** `EVENT` then one team or two (`EVENT nuggets vs warriors`; also `at`, `@`, `v`) opens that game of today's on the main page, from real data; `EVENT` alone lists today's games. Team names, cities, nicknames and codes (including EVENT aliases) autocomplete alongside players for all 30 NBA teams. Selecting a team opens its roster, today's game and tagged news. A real player's name, or part of it (accents and punctuation not needed), opens their page from `GET /api/players`: roster details, season averages, report status and today's game; several matches are listed. `BRUNSON LOG` or `NYK LOG 10` prints the latest five games or a requested positive count in the terminal. `LOG [count]` alone uses the selected real player or team. `GET /api/log` takes playerId or team plus count (default 5). Ingest reuses this and last season’s sportsdataverse box scores for regular-season results before today, newest first. Player logs require positive minutes and include prior teams. Player LOG accepts space-separated stats after the optional count, such as `BRUNSON LOG 10 PTS AST REB`. `AVG` is a separate player command for averages and sample size, such as `<player> AVG 10 PTS` or `AVG PTS AST` on a player page. Defaults are MIN PTS REB AST STL BLK TOV FG 3PT FT +/- PRA. Additional filters include PF OREB DREB FGM FGA 3PM 3PA FTM FTA PR PA RA STOCKS DD TD FG% 3P% FT% TS% EFG% AST/TO. FG, 3PT and FT show makes/attempts. The average row uses returned games, pooling attempts for percentages and totals for AST/TO. DD and TD are 0 or 1 per game. Missing inputs and undefined ratios show a dash. Team logs show final scores. Logs are stale after 12 hours. Otherwise ticker, then what to show: `INJ`, `PTS LINE`, `LOG`, `SPLIT`, `NEWS`. `?` asks the chatbot. `/` focuses the bar. `HELP` lists search, event, log, average, hit rate and clear commands. `HELP EVENT`, `HELP LOG`, `HELP AVG`, `HELP HIT`, `HELP STATS` and `HELP KEYS` autocomplete and show examples or shortcuts. `CLEAR` clears output but keeps history, Tab fills in the first match (or the highlighted one), ↑ goes from the input up to the matches, ← → move along them, ↓ comes back and Enter runs the highlighted one, ↑ ↓ recall earlier commands when no matches show, and the terminal height can be dragged. `SPLIT`, `NEWS`, `?` and `/` are proposed.
- **Times:** 12-hour with am or pm, such as `7:30 pm`.
- **Voice:** lowercase, short, exact. Names keep their capitals; tickers and commands are uppercase. Report, never tip: no "lock", "pick" or "sure thing". Never write "live" for polled odds.
- **Motion:** only two things move: the cursor blinks, and the injury strip scrolls left when its players do not fit (40px a second, held still under the pointer, and during keyboard focus; it can be dragged with the mouse). The cursor stops under `prefers-reduced-motion`; the strip moves regardless, by the owner's choice.

## Domain rules that are easy to get wrong

- **Season numbers:** sportsdataverse names a season by its end year. `2027` is 2026-27.
- **Teammate out:** a player who misses a game has no box score row. Count a teammate as out only if they were on that team on that date and have no row or zero minutes. A missing row alone could mean a trade.
- **Splits:** always return the number of games, the comparison without the filter, and the game list. Warn when there are fewer than 10 games.
- **Time:** store timestamps in UTC. An NBA game's date is its US Eastern date.
- **Player identity:** each source names players differently. Map them to our own player ID in one table, and never join on names in a query. Log names that fail to match.
- **Odds history:** append only. Save a row when a line or price changes, with book, player, market, side, line, price and time observed. PropLine's free plan has no line history, so a missed period cannot be recovered.
- **ESPN props:** `espn_nba_game_propbets` fails. Follow `prop_bets_$ref` from `espn_nba_game_odds` instead. It returns DraftKings only and does not label over and under. This is the fallback if PropLine falls short.

## PropLine budget

The free plan allows 1,000 requests a day. Player props are requested per game (`/events/{id}/odds`), so the cost is games × polls. Ten games every 5 minutes all day would be 2,880 requests, which is too many.

- Cap use at 900 a day, counted in Redis, and stop cleanly at the cap.
- Poll only in the hours before tip-off. Ten games every 6 minutes for 8 hours is 800 requests.
- Request several markets in one call if testing shows that works.
- Streaming is a paid feature, so "live" here means polled every few minutes. Say so in the UI.

## Chatbot

1. Ollama turns the question into JSON, for example:
   ```json
   { "player": "Jalen Brunson", "stat": "points", "venue": "home",
     "teammate_out": ["Karl-Anthony Towns"], "season": "current" }
   ```
2. The backend validates it against a fixed schema and resolves names to IDs. If a name is unclear, it asks.
3. A service runs a parameterized query. The model never writes SQL.
4. The answer shows the figure, sample size, comparison, games and the filters it assumed.

Keep the model behind one interface. Maintain a set of about 100 real questions with hand-checked answers, and rerun it after any chatbot change. The target is 98% correct.

## Targets

These are goals, **not results**. Do not state one as achieved, here or in a README, until a repeatable test in the repo shows it. Record the date, hardware, data size and load with each result.

| Target | How to measure |
|---|---|
| 5+ sportsbooks | Distinct books with NBA player points in one day's stored odds |
| Queries under 50 ms with concurrent load | 95th percentile database query time during a load test on at least one full season, with Redis off so the cache does not hide slow queries |
| About 70% fewer outside API calls | Outside calls with Redis on, compared with the same replayed traffic with Redis off |

Run `EXPLAIN (ANALYZE, BUFFERS)` before and after adding an index, and keep only indexes that help.

## Commands (planned)

```
docker compose up -d --build               # build and run the whole app, http://localhost:8082
docker compose logs -f ingest              # or backend, frontend, postgres
docker compose up -d postgres              # only the database, on port 5434
docker compose up -d --build backend       # rebuild and restart the API after a change
cd backend && ./mvnw verify                # backend tests
cd frontend && npm run dev                 # UI with hot reload, http://localhost:5173, using the Docker backend on 8081
cd frontend && npm test && npm run lint && npm run build  # tests, lint, type check and build
cd ingest && pip install -r requirements.txt
docker compose exec ingest python -m ingest [YYYY-MM-DD]  # load a date's games (today, US Eastern) and current injuries, now
docker compose exec ingest python -m ingest.roster      # load all 30 rosters and any new headshots, now
cd ingest && pytest                        # ingest tests
```

Without Docker, database tests run against a throwaway PostgreSQL named by `TEST_DATABASE_JDBC_URL` (backend) or `TEST_DATABASE_URL` (ingest), and are skipped if neither that nor Docker is there. The backend test empties its tables, so never point it at real data.

Tests must not call live APIs. Save real responses as fixtures and remove any keys.

## Deployment

Run everything locally with Docker Compose first. EC2 comes after the MVP works. AWS's free plan for new accounts ends after 6 months or when its credits run out, so EC2 is not free forever. Before creating anything there, get the owner's approval and set a billing alert. A small free instance is unlikely to run the Ollama model, so expect the chatbot to stay on the owner's PC.

## Build order

1. Test PropLine with `scripts/check_books.py`: which books and markets does the free plan really return?
2. Compose file, schema, stats ingestion and the odds collector. Start the collector early, because history cannot be bought back.
3. One player page: game log, home/away and teammate-out splits, today's line.
4. Chatbot on top of those same split queries.
5. Team pages, news, line movement chart and watchlist.
6. Load tests, then EC2.

Finish each step before starting the next. Alerts, daily brief, screener, projections, mobile and other sports come later.

## Working style

- Give simple, honest answers. Label guesses as guesses.
- If a request would break a rule in this file, do not just reject it. Say which rule it breaks and why that matters, then ask me whether to go ahead.
- Make small changes. Run the affected tests before calling work done.
- **Ask before adding tests.** When a feature makes sense to cover with a unit, integration or end-to-end test, say which tests you would add and what each would check, and wait for me to approve or decline. Do not write new tests without approval. Keeping existing tests correct and passing needs no approval.
- Add a brief comment above every new test explaining what behavior it checks.
- If a choice adds a tool, a cost or a new data source, ask first.
