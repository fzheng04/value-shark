import json
import os
from pathlib import Path

import pytest

from ingest import roster

FIXTURE = Path(__file__).parent / "fixtures" / "roster_lal_20261225.json"
MIGRATIONS = Path(__file__).resolve().parents[2] / "backend/src/main/resources/db/migration"


@pytest.fixture
def lakers(monkeypatch):
    monkeypatch.setattr(roster, "espn_nba_team_roster", lambda **_: json.loads(FIXTURE.read_text()))
    return roster.fetch_roster(13)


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


# A roster refresh updates returning players and clears departed players' team assignments.
def test_loading_updates_players_and_clears_who_left(connection, lakers):
    first = lakers.players[0]
    connection.execute("insert into player (espn_id, name) values (%s, 'Old Name')", (first.athlete_id,))
    roster.save_rosters(connection, [lakers])
    roster.save_rosters(connection, [roster.Roster(lakers.team, lakers.players[:2])])

    rows = connection.execute(
        "select p.name, t.abbreviation, p.position, p.jersey from player p"
        " left join team t on t.id = p.team_id order by p.id").fetchall()
    assert len(rows) == len(lakers.players)
    assert rows[0] == (first.name, "LAL", first.position, first.jersey)
    assert rows[2] == (lakers.players[2].name, None, None, None)


# An empty response cannot wipe out a team's roster.
def test_an_empty_roster_is_a_failed_read(monkeypatch):
    raw = json.loads(FIXTURE.read_text()) | {"athletes": []}
    monkeypatch.setattr(roster, "espn_nba_team_roster", lambda **_: raw)
    with pytest.raises(ValueError):
        roster.fetch_roster(13)
