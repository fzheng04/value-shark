import json
import os
from datetime import date
from pathlib import Path

import polars as pl
import pytest

from ingest import injury

FIXTURE = Path(__file__).parent / "fixtures" / "injuries_20261225.json"
MIGRATIONS = Path(__file__).resolve().parents[2] / "backend/src/main/resources/db/migration"
DONCIC = 3945274


def box(rows, day="2026-12-01", line=(30, 8, 9)):
    full = [(*row, day, "Luka Doncic" if row[0] == DONCIC else "Jimmy Butler III", 13, *line) for row in rows]
    columns = ["athlete_id", "season_type", "minutes", "game_date", "athlete_display_name", "team_id",
               "points", "rebounds", "assists"]
    return pl.DataFrame(full, schema=columns, orient="row")


@pytest.fixture
def injuries(monkeypatch):
    by_season = {
        2027: box([(DONCIC, 2, 36.0), (DONCIC, 2, 34.0), (DONCIC, 2, 0.0), (DONCIC, 1, 10.0), (None, 2, 12.0)]),
        2026: box([(DONCIC, 2, 20.0), (6430, 2, 31.0)]),
    }
    monkeypatch.setattr(injury, "espn_nba_injuries", lambda **_: json.loads(FIXTURE.read_text()))
    monkeypatch.setattr(injury, "load_nba_player_boxscore", lambda seasons: by_season[seasons[0]])
    injury.load_seasons.cache_clear()
    yield {i.name: i for i in injury.fetch_injuries(2027)}
    injury.load_seasons.cache_clear()


# The saved ESPN response maps to the expected injury details.
def test_reads_the_saved_list(injuries):
    luka = injuries["Luka Doncic"]
    assert (luka.athlete_id, luka.team_espn_id, luka.status, luka.body_part) == (DONCIC, 13, "Out", "Quadriceps")


# Minutes per game count only games the player actually played.
def test_averages_this_season_games_played(injuries):
    assert injuries["Luka Doncic"].minutes == injury.Minutes(35.0, 2, 2027)


# Players without current-season appearances use last season's minutes.
def test_uses_last_season_before_a_player_has_played(injuries):
    assert injuries["Jimmy Butler III"].minutes == injury.Minutes(31.0, 1, 2026)


# Scoring averages exclude today's games and fall back when no earlier games qualify.
def test_scoring_leaves_out_today_and_falls_back_to_last_season(monkeypatch):
    by_season = {
        2027: pl.concat([
            box([(DONCIC, 2, 36.0)], "2026-12-01", (30, 8, 9)),
            box([(DONCIC, 2, 34.0)], "2026-12-03", (20, 7, 6)),
            box([(DONCIC, 2, 0.0)], "2026-12-05", (0, 0, 0)),
            box([(DONCIC, 2, 30.0), (6430, 2, 30.0)], "2026-12-25", (60, 20, 20)),
        ]),
        2026: box([(DONCIC, 2, 20.0), (6430, 2, 31.0)], "2026-01-10", (18, 4, 3)),
    }
    monkeypatch.setattr(injury, "today_eastern", lambda: date(2026, 12, 25))
    monkeypatch.setattr(injury, "load_nba_player_boxscore", lambda seasons: by_season[seasons[0]])
    injury.load_seasons.cache_clear()
    scoring = injury.load_seasons(2027).scoring
    injury.load_seasons.cache_clear()

    assert scoring[DONCIC] == injury.Scoring(2027, 2, 25.0, 7.5, 7.5, 40.0)
    assert scoring[6430] == injury.Scoring(2026, 1, 18.0, 4.0, 3.0, 25.0)


# The season identifier uses the year the season ends.
def test_season_is_named_by_its_end_year():
    assert injury.season_of(date(2026, 10, 20)) == 2027
    assert injury.season_of(date(2027, 4, 1)) == 2027


@pytest.fixture
def connection():
    url = os.environ.get("TEST_DATABASE_URL")
    if not url:
        pytest.skip("set TEST_DATABASE_URL to a throwaway database")
    import psycopg
    with psycopg.connect(url, autocommit=True) as conn:
        conn.execute("drop schema if exists ingest_test cascade")
        conn.execute("create schema ingest_test")
        conn.execute("set search_path to ingest_test")
        for migration in sorted(MIGRATIONS.glob("V*.sql")):
            conn.execute(migration.read_text())
        yield conn
        conn.execute("drop schema ingest_test cascade")


# Refreshing injuries removes obsolete entries without deleting player records.
def test_saving_replaces_the_list_and_keeps_players(connection, injuries):
    listed = list(injuries.values())
    injury.save_injuries(connection, listed)
    injury.save_injuries(connection, listed[:1])
    assert connection.execute("select count(*) from injury").fetchone()[0] == 1
    assert connection.execute("select count(*) from player").fetchone()[0] == len(listed)
