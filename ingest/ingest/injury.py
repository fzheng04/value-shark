"""Read ESPN's current injury list, with each player's minutes per game, and store it."""

import logging
import re
from dataclasses import dataclass, field
from datetime import date, datetime, timezone
from functools import cache

import polars as pl
from sportsdataverse.nba import espn_nba_injuries, load_nba_player_boxscore

from .schedule import EASTERN, today_eastern

log = logging.getLogger(__name__)

REGULAR_SEASON = 2
# ESPN's injury list has no athlete ID field; it is only in the profile link.
ATHLETE_LINK = re.compile(r"/id/(\d+)")


@dataclass(frozen=True)
class Minutes:
    average: float
    games: int
    season: int


@dataclass(frozen=True)
class Scoring:
    """Averages a game. pra is points + rebounds + assists."""

    season: int
    games: int
    points: float
    rebounds: float
    assists: float
    pra: float


@dataclass(frozen=True)
class Injury:
    athlete_id: int
    name: str
    team_espn_id: int
    status: str
    body_part: str | None
    note: str | None
    reported_at: datetime | None
    minutes: Minutes | None


def season_of(day: date) -> int:
    """sportsdataverse names a season by its end year. A new one starts in October."""
    return day.year + 1 if day.month >= 10 else day.year


@dataclass(frozen=True)
class Athlete:
    athlete_id: int
    name: str
    team_espn_id: int


@dataclass(frozen=True)
class BoxSeasons:
    """This season's and last season's box scores, reduced to what we use."""

    minutes: dict[int, Minutes]
    athletes: list[Athlete]  # everyone listed, with the team of their latest game
    scoring: dict[int, Scoring] = field(default_factory=dict)  # games before today
    boxes: list[pl.DataFrame] = field(default_factory=list, repr=False)


def _averages(box: pl.DataFrame, season: int) -> dict[int, Minutes]:
    played = box.filter((pl.col("season_type") == REGULAR_SEASON) & (pl.col("minutes") > 0))
    rows = played.group_by("athlete_id").agg(average=pl.col("minutes").mean(), games=pl.len())
    return {
        int(row["athlete_id"]): Minutes(round(row["average"], 1), row["games"], season)
        for row in rows.to_dicts()
    }


def _scoring(box: pl.DataFrame, season: int, before: date) -> dict[int, Scoring]:
    played = box.filter(
        (pl.col("season_type") == REGULAR_SEASON) & (pl.col("minutes") > 0)
        # Today's game is shown on its own, so it must not be in the average too.
        & (pl.col("game_date").cast(pl.String) < before.isoformat()))
    rows = played.group_by("athlete_id").agg(
        games=pl.len(),
        points=pl.col("points").mean(),
        rebounds=pl.col("rebounds").mean(),
        assists=pl.col("assists").mean(),
        pra=(pl.col("points") + pl.col("rebounds") + pl.col("assists")).mean(),
    )
    return {
        int(row["athlete_id"]): Scoring(season, row["games"], *(
            round(row[stat], 1) for stat in ("points", "rebounds", "assists", "pra")))
        for row in rows.to_dicts()
        if row["pra"] is not None
    }


@cache
def load_seasons(season: int) -> BoxSeasons:
    """Minutes are this season's, or last season's for a player yet to play in this one."""
    minutes: dict[int, Minutes] = {}
    athletes: dict[int, Athlete] = {}
    scoring: dict[int, Scoring] = {}
    boxes = []
    for year in (season - 1, season):
        box = load_nba_player_boxscore(seasons=[year])
        if box.is_empty():
            continue
        box = box.filter(pl.col("athlete_id").is_not_null())  # ESPN leaves a few rows without one
        boxes.append(box)
        minutes |= _averages(box, year)
        scoring |= _scoring(box, year, today_eastern())
        latest = box.sort("game_date").group_by("athlete_id").agg(
            pl.col("athlete_display_name").last(), pl.col("team_id").last())
        for row in latest.to_dicts():
            athlete_id = int(row["athlete_id"])
            athletes[athlete_id] = Athlete(athlete_id, row["athlete_display_name"], int(row["team_id"]))
    return BoxSeasons(minutes, list(athletes.values()), scoring, boxes)


def _athlete_id(athlete: dict) -> int | None:
    for link in athlete.get("links") or []:
        found = ATHLETE_LINK.search(link.get("href", ""))
        if found:
            return int(found.group(1))
    return None


def _timestamp(text: str | None) -> datetime | None:
    return datetime.fromisoformat(text.replace("Z", "+00:00")) if text else None


def fetch_injuries(season: int) -> list[Injury]:
    raw = espn_nba_injuries(return_parsed=False)
    teams = raw["injuries"]  # a missing key is a failed read, not an empty list
    minutes = load_seasons(season).minutes
    injuries = []
    for team in teams:
        for entry in team.get("injuries", []):
            athlete = entry["athlete"]
            athlete_id = _athlete_id(athlete)
            if athlete_id is None:
                log.warning("no athlete id for %s, skipped", athlete.get("displayName"))
                continue
            injuries.append(Injury(
                athlete_id=athlete_id,
                name=athlete["displayName"],
                team_espn_id=int(team["id"]),
                status=entry["status"],
                body_part=(entry.get("details") or {}).get("type"),
                note=entry.get("shortComment"),
                reported_at=_timestamp(entry.get("date")),
                minutes=minutes.get(athlete_id),
            ))
    return injuries


def save_injuries(connection, injuries: list[Injury], read_at: datetime | None = None) -> None:
    """Replace the stored list with `injuries`, in one transaction."""
    read_at = read_at or datetime.now(timezone.utc)
    with connection.transaction(), connection.cursor() as cursor:
        cursor.execute("delete from injury")
        for injury in injuries:
            cursor.execute(
                """
                insert into player (espn_id, name) values (%s, %s)
                on conflict (espn_id) do update set name = excluded.name
                returning id
                """,
                (injury.athlete_id, injury.name),
            )
            player_id = cursor.fetchone()[0]
            minutes = injury.minutes
            cursor.execute(
                """
                insert into injury (player_id, team_espn_id, status, body_part, note, reported_at,
                                    avg_minutes, minutes_games, minutes_season)
                values (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                on conflict (player_id) do nothing
                """,
                (player_id, injury.team_espn_id, injury.status, injury.body_part, injury.note,
                 injury.reported_at, minutes and minutes.average, minutes and minutes.games,
                 minutes and minutes.season),
            )
        cursor.execute(
            """
            insert into injury_read (read_at) values (%s)
            on conflict (only_row) do update set read_at = excluded.read_at
            """,
            (read_at,),
        )
