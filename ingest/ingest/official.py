"""Read the official NBA injury report and store today's statuses.

The report has no player IDs, only "Last, First" names, so each name is matched to an ESPN athlete ID
here. Nothing is written to disk: the library parses the PDF in memory.
"""

import logging
import re
import unicodedata
from dataclasses import dataclass
from datetime import date, datetime, timezone

from sportsdataverse.nba import nba_injury_report

from .injury import EASTERN, Athlete, Minutes, load_seasons
from .schedule import Game

log = logging.getLogger(__name__)

SUFFIXES = {"jr", "sr", "ii", "iii", "iv", "v"}


@dataclass(frozen=True)
class Status:
    athlete_id: int
    name: str
    team_espn_id: int
    status: str
    reason: str | None
    minutes: Minutes | None


@dataclass(frozen=True)
class TeamReport:
    team_espn_id: int
    submitted: bool
    unmatched: int


@dataclass(frozen=True)
class Report:
    report_at: datetime
    teams: list[TeamReport]
    statuses: list[Status]


def name_key(name: str) -> str:
    """Such as "doncicluka" for both "Luka Dončić" and the report's "Doncic, Luka"."""
    if "," in name:
        last, first = name.split(",", 1)
        name = f"{first} {last}"
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    words = re.sub(r"[^a-z ]", "", plain.replace("-", " ")).split()
    words = [w for w in words if w not in SUFFIXES]
    return "".join(words[1:] + words[:1])


def _match(name: str, team_espn_id: int, athletes: list[Athlete]) -> Athlete | None:
    """The one athlete with that name on that team, else the only one anywhere (a recent trade)."""
    named = {a.athlete_id: a for a in athletes if name_key(a.name) == name_key(name)}
    on_team = [a for a in named.values() if a.team_espn_id == team_espn_id]
    found = on_team or list(named.values())
    return found[0] if len(found) == 1 else None


def fetch_report(day: date, games: list[Game], athletes: list[Athlete], season: int) -> Report:
    """The latest report's rows for `day`. `athletes` are those ESPN lists as injured."""
    frame = nba_injury_report()
    if frame.is_empty():
        raise RuntimeError("the official injury report could not be parsed")
    box = load_seasons(season)
    known = athletes + box.athletes
    team_ids = {t.name: t.espn_id for g in games for t in (g.away, g.home)}

    rows = [r for r in frame.to_dicts() if r["game_date"] == day]
    statuses: dict[int, Status] = {}
    submitted: dict[int, bool] = {}
    unmatched: dict[int, int] = {}
    for row in rows:
        team_id = team_ids.get(row["team"])
        if team_id is None:
            log.warning("no team called %s on %s, skipped", row["team"], day)
            continue
        if row["player_name"] is None:
            submitted.setdefault(team_id, False)
            continue
        submitted[team_id] = True
        athlete = _match(row["player_name"], team_id, known)
        if athlete is None:
            log.warning("could not match %s (%s)", row["player_name"], row["team"])
            unmatched[team_id] = unmatched.get(team_id, 0) + 1
            continue
        statuses[athlete.athlete_id] = Status(
            athlete_id=athlete.athlete_id,
            name=athlete.name,
            team_espn_id=team_id,
            status=row["current_status"],
            reason=row["reason"],
            minutes=box.minutes.get(athlete.athlete_id),
        )
    report_at = frame["report_datetime"][0].replace(tzinfo=EASTERN)
    teams = [TeamReport(t, done, unmatched.get(t, 0)) for t, done in submitted.items()]
    return Report(report_at, teams, list(statuses.values()))


def save_report(connection, day: date, report: Report, read_at: datetime | None = None) -> None:
    """Replace what is stored for `day` with `report`, in one transaction."""
    read_at = read_at or datetime.now(timezone.utc)
    with connection.transaction(), connection.cursor() as cursor:
        cursor.execute("delete from official_status where game_date = %s", (day,))
        cursor.execute("delete from official_report where game_date = %s", (day,))
        for team in report.teams:
            cursor.execute(
                """
                insert into official_report (team_espn_id, game_date, submitted, unmatched,
                                             report_at, read_at)
                values (%s, %s, %s, %s, %s, %s)
                """,
                (team.team_espn_id, day, team.submitted, team.unmatched, report.report_at, read_at),
            )
        for status in report.statuses:
            cursor.execute(
                """
                insert into player (espn_id, name) values (%s, %s)
                on conflict (espn_id) do update set name = excluded.name
                returning id
                """,
                (status.athlete_id, status.name),
            )
            player_id = cursor.fetchone()[0]
            minutes = status.minutes
            cursor.execute(
                """
                insert into official_status (player_id, game_date, team_espn_id, status, reason,
                                             avg_minutes, minutes_games, minutes_season)
                values (%s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (player_id, day, status.team_espn_id, status.status, status.reason,
                 minutes and minutes.average, minutes and minutes.games, minutes and minutes.season),
            )
