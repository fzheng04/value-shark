import json
import os
from datetime import date, datetime, timezone
from pathlib import Path

import pytest

from ingest import schedule
from ingest.config import connection_settings

FIXTURE = Path(__file__).parent / "fixtures" / "scoreboard_20261225.json"
MIGRATION = (Path(__file__).resolve().parents[2]
             / "backend/src/main/resources/db/migration/V1__teams_and_games.sql")
DAY = date(2026, 12, 25)


@pytest.fixture
def games(monkeypatch):
    """Parse the saved ESPN response with sportsdataverse's own parser, without the network."""
    import sys
    module = sys.modules[schedule.espn_nba_schedule.__module__]
    monkeypatch.setattr(module, "_download_json", lambda *a, **k: json.loads(FIXTURE.read_text()))
    return schedule.fetch_games(DAY)


# The saved ESPN schedule maps to the expected games and team details.
def test_reads_the_saved_slate(games):
    assert len(games) == 5
    first = games[0]
    assert (first.away.abbreviation, first.home.abbreviation) == ("SA", "NY")
    assert (first.away.record, first.home.record) == ("26-6", "15-15")
    assert first.start_time == datetime(2026, 12, 25, 17, tzinfo=timezone.utc)
    assert first.time_confirmed
    assert first.status == "STATUS_SCHEDULED"


# A missing team record stays unknown.
def test_missing_record_is_none():
    assert schedule._record(None) is None
    assert schedule._record([{"type": "home", "summary": "1-0"}]) is None


# Configuration errors identify the missing database settings.
def test_settings_name_what_is_missing(tmp_path, monkeypatch):
    for key in ("POSTGRES_DB", "POSTGRES_USER", "POSTGRES_PASSWORD"):
        monkeypatch.delenv(key, raising=False)
    with pytest.raises(SystemExit, match="POSTGRES_DB"):
        connection_settings(tmp_path / "none")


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
        conn.execute(MIGRATION.read_text())
        yield conn
        conn.execute("drop schema ingest_test cascade")


# Repeated imports avoid duplicates and remove games moved to another date.
def test_saving_twice_does_not_duplicate_and_drops_moved_games(connection, games):
    schedule.save_games(connection, DAY, games)
    schedule.save_games(connection, DAY, games)
    assert connection.execute("select count(*) from game").fetchone()[0] == 5
    assert connection.execute("select count(*) from team").fetchone()[0] == 10

    schedule.save_games(connection, DAY, games[1:])
    assert connection.execute("select count(*) from game").fetchone()[0] == 4

    schedule.save_games(connection, DAY, [])
    assert connection.execute("select count(*) from game").fetchone()[0] == 0
    assert connection.execute("select count(*) from schedule_read").fetchone()[0] == 1
