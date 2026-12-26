# Design system (v0.2)

Imported on 2026-12-25 from the Claude design "Shark Logo Design":
https://claude.ai/code/artifact/25ec5260-9532-4ee0-9409-e4aba03cc695

Values are in `frontend/src/design-system/tokens.css`. Original pages are in `source/`;
open `source/design-system.html` for layouts and exact markup. The main page in `frontend/src/` uses these tokens.

**Every player, team, book and figure in the source is invented.** Never copy them into
the app. Test fixtures come from saved real responses.

## Principles

- Dark ground only. Square corners, hairline borders, no shadows.
- Signal is spent sparingly: one fin, one primary action per view, one key figure per panel.
- Alert means something is missing or broken: a player is out, a price is stale, a source
  failed. Always with the word, never colour alone, except injury status letters.
- ▲ and ▼ only say which way a line moved. They stay in ink, since a rising line is good
  for one side and bad for the other.
- One font: IBM Plex Mono, weights 400, 500 and 600. Nothing below 12px. Tabular figures.
  The app bundles it (`@fontsource/ibm-plex-mono`); do not load it from Google Fonts.
- Tickers and commands are uppercase. Everything else is lowercase, apart from names.
- Page sections are spaced 32 and 48. In the terminal: 8 between panels, 12 inside.

## Logo

- The wordmark is "value" then "sh", a fin, "rk", on one line with both words the same size. The fin is the a. Give screen readers the real "a".
- Fin shape: `clip-path: polygon(0 100%, 18% 62%, 40% 28%, 70% 0, 66% 40%, 70% 70%, 80% 100%)`, filled with signal.
- The mark is the fin on a sonar scope: three rings and a crosshair, in the ring colour.
- Keep clear space equal to the fin's height on every side.
- The fin is the only signal-coloured shape in the logo. Never stretch, outline or recolour it
  outside the palette.
- App icon: 96px minimum.

## Basic components

| Component | Spec |
|---|---|
| Button | 14px/500, padding 12px 20px, 1px signal border |
| Primary | Signal fill, ground text. Hover: ink fill |
| Secondary | Signal text. Hover: signal fill, ground text |
| Ghost | No border, ink text. Hover: signal text |
| Disabled | Ring border, muted text |
| Input | Label above (12px, muted), 16px text, ring border, signal border on focus |
| Focus | 2px ink outline, 2px offset |
| Injury tag | A letter, full word on hover. O alert, D `#ff9f43`, Q `#f2d14a`, P `#5fd38a`, `DTD` muted |
| Data tag | `stale · 38m` alert, `small sample · 8 games` ink, active filter muted |
| Ticker card | Header (team, opponent, tip time), name, key figure in signal, odds footer |
| Odds value | Line, over, under, sportsbook and age. Never without the last two |

## Command bar

- `$` prompt, `/` focuses it, ↑ ↓ choose, enter opens, esc closes.
- Ticker first, then what to show. A ticker alone opens its dashboard.
- Matches open below with the first selected. Similar names show full name and team.
- An unknown command says what it could not read and keeps the text.

| Command | Shows |
|---|---|
| `TICKER` | Dashboard |
| `TEAM INJ` | Team injuries |
| `TICKER PTS LINE` | Line movement for one market |
| `TICKER LOG` | Game log |
| `TICKER SPLIT` | Home, away and teammate-out splits |
| `TICKER NEWS` | News |
| `? question` | Chatbot |

## Dashboard and panels

- Command bar, then a ticker header, then panels: odds, line movement, game log, splits,
  injuries, news. One ticker drives every panel.
- A panel is a hairline frame with a header and body. Header: content on the left, source
  or read time on the right. Panels drop to one column on a narrow window.

| State | Show |
|---|---|
| Loading | Muted "reading odds" with a cursor |
| Empty | What is missing, in a sentence |
| Stale | Old figures muted, `stale` in alert, last read time |
| Error | `error` in alert, what failed, a "try again" button |

Never fill a gap with a made-up or old figure that looks current. On refresh, keep the old
figures until new ones arrive.

## Tables

- 13px rows with hairlines, no stripes; hover fills with the ring colour.
- Numbers align right, words left. Use a true minus sign and show the plus on positive prices.
- Mark "best" (signal, with the word) only among books showing the same line. A stale row
  turns muted and cannot be best.
- Every average sits beside its number of games. Fewer than 10 is marked small.

## Line movement

- One row per book on the same scale. The selected book takes signal, the rest ink.
- Steps, not slopes. Break the line and say "no data" where nothing was recorded.
- End at the last read, not at now.
- Filled square: line moved. Hollow square: price moved, same line.
- A time slider or pointer reads every book at once. Every chart has a table view.

## Chatbot

Every answer shows, in order: the figure, games counted, the comparison without the filter,
the filters as tags, and the game list. The figure is computed from stored games, never
written by the model. If a name is unclear, ask which. If there is no answer, say why.

## Voice

- Lowercase, short, exact. Borrow from the terminal: `$` prompts, a blinking cursor.
  It blinks on the live prompt only and stops when reduced motion is set.
- Report, never tip. No locks, picks or sure things. Never joke about the shark.
- Show the age of odds and never write "live".
- Say "5 of 8 over 24.5", not "Marlow is a lock tonight!"

## Open points

- The age at which a price becomes stale is not defined.
- `CLAUDE.md` proposes TradingView Lightweight Charts. Whether it can draw this line chart
  (rows per book, gaps, two marker types) is untested.
