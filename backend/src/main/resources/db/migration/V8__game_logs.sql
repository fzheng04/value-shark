-- Historical box scores are independent of the daily schedule.
create table game_log (
    game_espn_id bigint not null,
    game_date date not null,
    team text not null,
    opponent text not null,
    home boolean not null,
    score integer not null,
    opponent_score integer not null,
    primary key (game_espn_id, team)
);

create table player_log (
    game_espn_id bigint not null,
    team text not null,
    player_id bigint not null references player (id),
    minutes numeric not null,
    points integer,
    rebounds integer,
    assists integer,
    primary key (game_espn_id, player_id),
    foreign key (game_espn_id, team) references game_log
);

create table game_log_read (
    only_row boolean primary key default true check (only_row),
    read_at timestamptz not null
);
