"""Store each rostered player's season averages."""

from datetime import datetime, timezone

from .injury import Scoring


def save_averages(connection, scoring: dict[int, Scoring], read_at: datetime | None = None) -> int:
    """Replace the stored averages, matched on ESPN's athlete ID. Returns how many were stored."""
    # Box scores with nobody in them are a failed read, not a league with no averages.
    if not scoring:
        raise ValueError("no season averages")
    read_at = read_at or datetime.now(timezone.utc)
    stored = 0
    with connection.transaction(), connection.cursor() as cursor:
        cursor.execute("delete from player_average")
        for athlete_id, s in scoring.items():
            cursor.execute(
                """
                insert into player_average (player_id, season, games, points, rebounds, assists, pra)
                select id, %s, %s, %s, %s, %s, %s from player where espn_id = %s
                """,
                (s.season, s.games, s.points, s.rebounds, s.assists, s.pra, athlete_id),
            )
            stored += cursor.rowcount
        cursor.execute(
            """
            insert into player_average_read (read_at) values (%s)
            on conflict (only_row) do update set read_at = excluded.read_at
            """,
            (read_at,),
        )
    return stored
