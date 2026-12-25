-- From ESPN's team rosters. All three are null for a player on no roster.
alter table player
    add column team_id  bigint references team (id),
    add column position text,
    add column jersey   text;

-- Every player with their status on the last official report their team filed. report_date is that
-- report's date. A null status means the player is not on it, not that they are known to be healthy.
create view player_status as
select p.id as player_id, p.espn_id, p.name, t.abbreviation as team, p.position, p.jersey,
       s.status, s.reason, r.report_date
from player p
left join team t on t.id = p.team_id
left join lateral (select max(game_date) as report_date
                   from official_report
                   where team_espn_id = t.espn_id and submitted) r on true
left join official_status s
    on s.player_id = p.id and s.team_espn_id = t.espn_id and s.game_date = r.report_date;
