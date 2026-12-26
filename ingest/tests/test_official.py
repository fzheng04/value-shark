from datetime import date, datetime, timezone
from pathlib import Path

import pytest
from sportsdataverse.nba import parse_nba_injury_report

from ingest import official
from ingest.injury import Athlete, BoxSeasons, Minutes
from ingest.schedule import Game, Team

from test_injury import connection  # noqa: F401  (database fixture)

PDF = Path(__file__).parent / "fixtures" / "injury_report_20261225.pdf"
DAY = date(2026, 12, 25)


def game(away, home):
    teams = [Team(espn_id, "", name, None) for espn_id, name in (away, home)]
    return Game(1, datetime(2026, 12, 25, 22, tzinfo=timezone.utc), True, "STATUS_SCHEDULED", *teams)


@pytest.fixture
def report(monkeypatch):
    monkeypatch.setattr(official, "nba_injury_report", lambda: parse_nba_injury_report(PDF))
    box = BoxSeasons({1: Minutes(35.9, 25, 2027)}, [Athlete(1, "Luka Dončić", 13), Athlete(2, "Joel Embiid", 20)])
    monkeypatch.setattr(official, "load_seasons", lambda season: box)
    games = [game((20, "Philadelphia 76ers"), (13, "Los Angeles Lakers"))]
    return official.fetch_report(DAY, games, [], 2027)


# Matched players receive official statuses and unmatched names count against their team.
def test_matches_names_and_counts_the_ones_it_cannot(report):
    statuses = {s.athlete_id: s for s in report.statuses}
    assert (statuses[1].status, statuses[1].team_espn_id, statuses[1].minutes.average) == ("Out", 13, 35.9)
    assert statuses[2].status == "Out"
    teams = {t.team_espn_id: t for t in report.teams}
    assert teams[13].submitted and teams[13].unmatched == 2  # Grimes and Thiero are not in this box
    assert report.report_at.hour == 14


# Name normalization reconciles spelling differences between the NBA and ESPN.
@pytest.mark.parametrize(("report_name", "espn_name"), [
    ("Butler III, Jimmy", "Jimmy Butler III"),
    ("Shannon Jr, Terrence", "Terrence Shannon Jr."),
    ("Melton, De'Anthony", "De'Anthony Melton"),
    ("Doncic, Luka", "Luka Dončić"),
])
def test_report_and_espn_spellings_agree(report_name, espn_name):
    assert official.name_key(report_name) == official.name_key(espn_name)


# Saving an updated report replaces the previous entries for that day.
def test_saving_twice_replaces_the_day(connection, report):
    official.save_report(connection, DAY, report)
    official.save_report(connection, DAY, report)
    assert connection.execute("select count(*) from official_status").fetchone()[0] == 2
    assert connection.execute("select count(*) from official_report").fetchone()[0] == 2
