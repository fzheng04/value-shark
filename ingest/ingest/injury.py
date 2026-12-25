"""Read ESPN's current injury list, with each player's minutes per game, and store it."""

import logging
import re
from dataclasses import dataclass
from datetime import date, datetime, timezone

import polars as pl
from sportsdataverse.nba import espn_nba_injuries, load_nba_player_boxscore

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


def _averages(season: int) -> dict[int, Minutes]:
    box = load_nba_player_boxscore(seasons=[season])
    if box.is_empty():
        return {}
    played = box.filter((pl.col("season_type") == REGULAR_SEASON) & (pl.col("minutes") > 0))
    rows = played.group_by("athlete_id").agg(average=pl.col("minutes").mean(), games=pl.len())
    return {
        int(row["athlete_id"]): Minutes(round(row["average"], 1), row["games"], season)
        for row in rows.to_dicts()
    }


def minutes_per_game(season: int) -> dict[int, Minutes]:
    """This season's average, or last season's for a player yet to play in this one."""
    return {**_averages(season - 1), **_averages(season)}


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
    minutes = minutes_per_game(season)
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
