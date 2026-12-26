"""python -m ingest.roster: load every NBA team's roster from ESPN."""

from dataclasses import dataclass

import psycopg
from sportsdataverse.nba import espn_nba_team_roster, espn_nba_teams

from .config import connection_settings
from .headshots import save_headshots
from .schedule import Team, save_team

TEAMS = 30


@dataclass(frozen=True)
class Player:
    athlete_id: int
    name: str
    position: str | None
    jersey: str | None
    has_headshot: bool = False


@dataclass(frozen=True)
class Roster:
    team: Team
    players: list[Player]


def fetch_roster(team_espn_id: int) -> Roster:
    raw = espn_nba_team_roster(team_id=team_espn_id, return_parsed=False)
    team = raw["team"]
    players = [
        Player(
            athlete_id=int(a["id"]),
            name=a["displayName"],
            position=(a.get("position") or {}).get("abbreviation"),
            jersey=a.get("jersey"),
            has_headshot=bool(a.get("headshot")),
        )
        for a in raw["athletes"]
    ]
    # An empty roster is a failed read. Saving it would take everyone off the team.
    if not players:
        raise ValueError(f"no players for team {team_espn_id}")
    return Roster(Team(int(team["id"]), team["abbreviation"], team["displayName"], None), players)


def fetch_rosters() -> list[Roster]:
    ids = [int(i) for i in espn_nba_teams()["team_id"]]
    if len(ids) != TEAMS:
        raise ValueError(f"expected {TEAMS} teams, got {len(ids)}")
    return [fetch_roster(i) for i in ids]


def save_rosters(connection, rosters: list[Roster]) -> None:
    """Make every player's team match `rosters`, which must be the whole league, in one transaction."""
    with connection.transaction(), connection.cursor() as cursor:
        for roster in rosters:
            team_id = save_team(cursor, roster.team)
            for player in roster.players:
                cursor.execute(
                    """
                    insert into player (espn_id, name, team_id, position, jersey)
                    values (%s, %s, %s, %s, %s)
                    on conflict (espn_id) do update set
                        name = excluded.name,
                        team_id = excluded.team_id,
                        position = excluded.position,
                        jersey = excluded.jersey
                    """,
                    (player.athlete_id, player.name, team_id, player.position, player.jersey),
                )
        # Anyone no longer on a roster keeps their row, for the history that points at it.
        cursor.execute(
            "update player set team_id = null, position = null, jersey = null where espn_id <> all(%s::bigint[])",
            ([p.athlete_id for r in rosters for p in r.players],),
        )


def main() -> None:
    rosters = fetch_rosters()
    with psycopg.connect(**connection_settings()) as connection:
        save_rosters(connection, rosters)
    print(f"stored {sum(len(r.players) for r in rosters)} players on {len(rosters)} rosters")
    saved, failed = save_headshots([p.athlete_id for r in rosters for p in r.players if p.has_headshot])
    print(f"saved {saved} new headshots, {failed} failed")


if __name__ == "__main__":
    main()
