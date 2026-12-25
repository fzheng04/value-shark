"""python -m ingest [YYYY-MM-DD]: load that US Eastern date's games, today's by default.

Also reloads the injury list, which ESPN only gives as it stands now.
"""

import sys
from datetime import date

import psycopg

from .config import connection_settings
from .injury import fetch_injuries, save_injuries, season_of
from .schedule import fetch_games, save_games, today_eastern


def main(argv: list[str]) -> None:
    day = date.fromisoformat(argv[0]) if argv else today_eastern()
    games = fetch_games(day)
    with psycopg.connect(**connection_settings()) as connection:
        save_games(connection, day, games)
        print(f"{day}: stored {len(games)} games")
        injuries = fetch_injuries(season_of(today_eastern()))
        save_injuries(connection, injuries)
        print(f"stored {len(injuries)} injuries")


if __name__ == "__main__":
    main(sys.argv[1:])
