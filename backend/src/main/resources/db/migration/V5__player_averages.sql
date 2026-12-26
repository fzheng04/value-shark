-- Regular season averages a game, before the day they were read. A player with no game this season
-- keeps last season's. Replaced on every read.
create table player_average (
    player_id  bigint primary key references player (id),
    season     integer not null,          -- end year, so 2027 is 2026-27
    games      integer not null,
    points     numeric(4, 1) not null,
    rebounds   numeric(4, 1) not null,
    assists    numeric(4, 1) not null,
    pra        numeric(4, 1) not null      -- averaged before rounding, so not always the sum of the three
);

create table player_average_read (
    only_row  boolean primary key default true check (only_row),
    read_at   timestamptz not null
);
