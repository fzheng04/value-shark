-- The official NBA injury report, kept per team and game date.
create table official_report (
    team_espn_id  bigint not null,
    game_date     date not null,          -- US Eastern
    submitted     boolean not null,       -- false while the report says NOT YET SUBMITTED
    unmatched     integer not null,       -- listed names we could not match to a player
    report_at     timestamptz not null,   -- the time printed on the report
    read_at       timestamptz not null,
    primary key (team_espn_id, game_date)
);

create table official_status (
    player_id       bigint not null references player (id),
    game_date       date not null,
    team_espn_id    bigint not null,
    status          text not null,        -- Out, Doubtful, Questionable, Probable or Available
    reason          text,
    -- Regular season minutes per game played. All three are null for a player with none.
    avg_minutes     numeric(4, 1),
    minutes_games   integer,
    minutes_season  integer,              -- end year, so 2027 is 2026-27
    primary key (player_id, game_date)
);
