alter table player_log
    add column steals integer,
    add column blocks integer,
    add column turnovers integer,
    add column fouls integer,
    add column offensive_rebounds integer,
    add column defensive_rebounds integer,
    add column field_goals_made integer,
    add column field_goals_attempted integer,
    add column three_point_field_goals_made integer,
    add column three_point_field_goals_attempted integer,
    add column free_throws_made integer,
    add column free_throws_attempted integer,
    add column plus_minus integer;
