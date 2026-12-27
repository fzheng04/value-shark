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
        "steals", "blocks", "turnovers",
        "fouls", "offensive_rebounds", "defensive_rebounds",
        "field_goals_made", "field_goals_attempted", "three_point_field_goals_made",
        "three_point_field_goals_attempted", "free_throws_made", "free_throws_attempted",
        pl.col("plus_minus").str.strip_chars().cast(pl.Int32, strict=False),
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
                points integer, rebounds integer, assists integer,
                steals integer, blocks integer, turnovers integer,
                fouls integer, offensive_rebounds integer, defensive_rebounds integer,
                field_goals_made integer, field_goals_attempted integer, three_point_field_goals_made integer,
                three_point_field_goals_attempted integer, free_throws_made integer, free_throws_attempted integer,
                plus_minus integer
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
            insert into player_log (game_espn_id, team, player_id, minutes, points, rebounds, assists,
                steals, blocks, turnovers,
                fouls, offensive_rebounds, defensive_rebounds,
                field_goals_made, field_goals_attempted, three_point_field_goals_made,
                three_point_field_goals_attempted, free_throws_made, free_throws_attempted,
                plus_minus)
            select b.game_id, b.team, p.id, b.minutes, b.points, b.rebounds, b.assists,
                b.steals, b.blocks, b.turnovers,
                b.fouls, b.offensive_rebounds, b.defensive_rebounds,
                b.field_goals_made, b.field_goals_attempted, b.three_point_field_goals_made,
                b.three_point_field_goals_attempted, b.free_throws_made, b.free_throws_attempted,
                b.plus_minus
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
