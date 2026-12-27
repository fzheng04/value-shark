"""Regular-season results and appearances from the same boxes as season averages."""

from datetime import date

import polars as pl


def log_rows(box: pl.DataFrame, before: date) -> pl.DataFrame:
    return box.filter(
        (pl.col("season_type") == 2) & (pl.col("game_date") < before)
        & (pl.col("minutes") > 0) & (pl.col("team_score") != pl.col("opponent_team_score"))
        & pl.col("home_away").is_in(["home", "away"])
    ).select(
        "game_id", "game_date", "team_abbreviation", "opponent_team_abbreviation",
        pl.col("home_away") == "home", "team_score", "opponent_team_score",
        "athlete_id", "minutes", "points", "rebounds", "assists",
    ).unique(subset=["game_id", "athlete_id"])


def save_logs(connection, boxes: list[pl.DataFrame], before: date) -> int:
    rows = [log_rows(box, before) for box in boxes]
    if not any(len(frame) for frame in rows):
        raise ValueError("no game logs")
    with connection.transaction(), connection.cursor() as cursor:
        cursor.execute("""
            create temporary table boxes (
                game_id bigint, day date, team text, opponent text, home boolean,
                score integer, against integer, athlete_id bigint, minutes numeric,
                points integer, rebounds integer, assists integer
            ) on commit drop
        """)
        with cursor.copy("copy boxes from stdin") as copy:
            for frame in rows:
                for row in frame.iter_rows():
                    copy.write_row(row)
        cursor.execute("delete from player_log")
        cursor.execute("delete from game_log")
        cursor.execute("""
            insert into game_log
            select distinct game_id, day, team, opponent, home, score, against from boxes
        """)
        cursor.execute("""
            insert into player_log
            select b.game_id, b.team, p.id, b.minutes, b.points, b.rebounds, b.assists
            from boxes b join player p on p.espn_id = b.athlete_id
        """)
        count = cursor.rowcount
        if not count:
            raise ValueError("no players matched game logs")
        cursor.execute("""
            insert into game_log_read (read_at) values (now())
            on conflict (only_row) do update set read_at = excluded.read_at
        """)
        return count
