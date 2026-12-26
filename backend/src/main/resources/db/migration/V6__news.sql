-- ESPN's news items that pass ingest's game-info filter. The article itself stays with ESPN.
create table news (
    espn_id           bigint primary key,
    kind              text not null,          -- ESPN's type: Preview, HeadlineNews or Story
    headline          text not null,
    summary           text,
    url               text not null,
    published_at      timestamptz not null,
    -- ESPN's tags, matched to team.espn_id and player.espn_id when read, never on names.
    team_espn_ids     bigint[] not null,
    athlete_espn_ids  bigint[] not null
);

create index news_published on news (published_at desc);

create table news_read (
    only_row  boolean primary key default true check (only_row),
    read_at   timestamptz not null
);
