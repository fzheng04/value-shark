-- One row per person. Other sources' IDs will be added here, never joined on names.
create table player (
    id       bigint generated always as identity primary key,
    espn_id  bigint not null unique,
    name     text not null
);

-- ESPN's current injury list, replaced on every read.
create table injury (
    player_id       bigint primary key references player (id),
    team_espn_id    bigint not null,
    status          text not null,          -- ESPN's wording, such as Out or Day-To-Day
    body_part       text,
    note            text,
    reported_at     timestamptz,
    -- Regular season minutes per game played. All three are null for a player with none.
    avg_minutes     numeric(4, 1),
    minutes_games   integer,
    minutes_season  integer                 -- end year, so 2027 is 2026-27
);

-- When the list was last read. Tells "never read" apart from "nobody hurt".
create table injury_read (
    only_row  boolean primary key default true check (only_row),
    read_at   timestamptz not null
);
