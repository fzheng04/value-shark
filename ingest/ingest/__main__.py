"""python -m ingest [YYYY-MM-DD]: load that US Eastern date's games, today's by default.

Also reloads ESPN's injury list and today's official NBA injury report, which only describe the
present. Game news is added from ESPN's feed.
"""

import logging
import sys
from datetime import date

import psycopg

from .averages import save_averages
from .config import connection_settings
from .game_logs import save_logs
from .injury import Athlete, fetch_injuries, load_seasons, save_injuries, season_of
from .news import fetch_news, save_news
from .official import fetch_report, save_report
from .schedule import fetch_games, save_games, today_eastern


def load_news(connection) -> bool:
    """False when the news could not be loaded, which must not stop the rest."""
    try:
        items = fetch_news()
        save_news(connection, items)
    except Exception:
        logging.exception("news not loaded")
        return False
    print(f"stored {len(items)} news items")
    return True


def main(argv: list[str]) -> None:
    day = date.fromisoformat(argv[0]) if argv else today_eastern()
    games = fetch_games(day)
    with psycopg.connect(**connection_settings()) as connection:
        save_games(connection, day, games)
        print(f"{day}: stored {len(games)} games")
        today = today_eastern()
        season = season_of(today)
        injuries = fetch_injuries(season)
        save_injuries(connection, injuries)
        print(f"stored {len(injuries)} injuries")
        # Already downloaded for the minutes above.
        print(f"stored {save_averages(connection, load_seasons(season).scoring)} season averages")
        try:
            print(f"stored {save_logs(connection, load_seasons(season).boxes, today)} player game logs")
            logs_loaded = True
        except Exception:
            logging.exception("game logs not loaded")
            logs_loaded = False
        news_loaded = load_news(connection)
        # Last, so that a failure here leaves the schedule and ESPN's list loaded.
        todays_games = games if day == today else fetch_games(today)
        if todays_games:
            load_report(connection, today, todays_games, injuries, season)
    if not news_loaded or not logs_loaded:
        raise SystemExit(1)


def load_report(connection, today, todays_games, injuries, season) -> None:
    listed = [Athlete(i.athlete_id, i.name, i.team_espn_id) for i in injuries]
    try:
        report = fetch_report(today, todays_games, listed, season)
        save_report(connection, today, report)
    except Exception:
        logging.exception("official injury report not loaded")
        raise SystemExit(1)
    print(f"stored {len(report.statuses)} official statuses, report of {report.report_at:%H:%M} ET")


if __name__ == "__main__":
    main(sys.argv[1:])
