create table team (
    id            bigint generated always as identity primary key,
    espn_id       bigint not null unique,
    abbreviation  text not null,
    name          text not null
);

create table game (
    id              bigint generated always as identity primary key,
    espn_id         bigint not null unique,
    game_date       date not null,          -- US Eastern
    start_time      timestamptz not null,
    time_confirmed  boolean not null,
    status          text not null,          -- ESPN status name, such as STATUS_SCHEDULED
    away_team_id    bigint not null references team (id),
    home_team_id    bigint not null references team (id),
    away_record     text,
    home_record     text
);

create index game_date_idx on game (game_date);

-- When a date's schedule was last read. Tells "never read" apart from "no games".
create table schedule_read (
    game_date  date primary key,
    read_at    timestamptz not null
);
