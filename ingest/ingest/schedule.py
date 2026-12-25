"""Read one US Eastern date's NBA games from ESPN and store them."""

from dataclasses import dataclass
from datetime import date, datetime, timezone
from zoneinfo import ZoneInfo

from sportsdataverse.nba import espn_nba_schedule

EASTERN = ZoneInfo("America/New_York")


@dataclass(frozen=True)
class Team:
    espn_id: int
    abbreviation: str
    name: str
    record: str | None


@dataclass(frozen=True)
class Game:
    espn_id: int
    start_time: datetime
    time_confirmed: bool
    status: str
    away: Team
    home: Team


def today_eastern() -> date:
    return datetime.now(EASTERN).date()


def _record(records) -> str | None:
    """The overall won-lost record, or None when ESPN gives none."""
    for record in records if records is not None else []:
        if record.get("type") == "total":
            return record.get("summary")
    return None


def _team(row: dict, side: str) -> Team:
    return Team(
        espn_id=int(row[f"{side}_id"]),
        abbreviation=row[f"{side}_abbreviation"],
        name=row[f"{side}_display_name"],
        record=_record(row.get(f"{side}_records")),
    )


def fetch_games(day: date) -> list[Game]:
    frame = espn_nba_schedule(dates=int(day.strftime("%Y%m%d")))
    return [
        Game(
            espn_id=int(row["game_id"]),
            start_time=datetime.fromisoformat(row["date"].replace("Z", "+00:00")),
            time_confirmed=bool(row["time_valid"]),
            status=row["status_type_name"],
            away=_team(row, "away"),
            home=_team(row, "home"),
        )
        for row in frame.to_dicts()
    ]


def _save_team(cursor, team: Team) -> int:
    cursor.execute(
        """
        insert into team (espn_id, abbreviation, name) values (%s, %s, %s)
        on conflict (espn_id) do update
            set abbreviation = excluded.abbreviation, name = excluded.name
        returning id
        """,
        (team.espn_id, team.abbreviation, team.name),
    )
    return cursor.fetchone()[0]


def save_games(connection, day: date, games: list[Game], read_at: datetime | None = None) -> None:
    """Make the stored slate for `day` match `games`, in one transaction."""
    read_at = read_at or datetime.now(timezone.utc)
    with connection.transaction(), connection.cursor() as cursor:
        for game in games:
            away_id = _save_team(cursor, game.away)
            home_id = _save_team(cursor, game.home)
            cursor.execute(
                """
                insert into game (espn_id, game_date, start_time, time_confirmed, status,
                                  away_team_id, home_team_id, away_record, home_record)
                values (%s, %s, %s, %s, %s, %s, %s, %s, %s)
                on conflict (espn_id) do update set
                    game_date = excluded.game_date,
                    start_time = excluded.start_time,
                    time_confirmed = excluded.time_confirmed,
                    status = excluded.status,
                    away_team_id = excluded.away_team_id,
                    home_team_id = excluded.home_team_id,
                    away_record = excluded.away_record,
                    home_record = excluded.home_record
                """,
                (game.espn_id, day, game.start_time, game.time_confirmed, game.status,
                 away_id, home_id, game.away.record, game.home.record),
            )
        # A game ESPN no longer lists on this date has moved or been dropped.
        cursor.execute(
            "delete from game where game_date = %s and espn_id <> all(%s::bigint[])",
            (day, [game.espn_id for game in games]),
        )
        cursor.execute(
            """
            insert into schedule_read (game_date, read_at) values (%s, %s)
            on conflict (game_date) do update set read_at = excluded.read_at
            """,
            (day, read_at),
        )
