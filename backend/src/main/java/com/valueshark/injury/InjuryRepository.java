package com.valueshark.injury;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class InjuryRepository {

    private final JdbcClient jdbc;

    public InjuryRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Instant> readAt() {
        return jdbc.sql("select read_at from injury_read")
                .query((row, n) -> row.getObject("read_at", OffsetDateTime.class).toInstant())
                .optional();
    }

    public boolean scheduleRead(LocalDate date) {
        return jdbc.sql("select exists (select 1 from schedule_read where game_date = ?)")
                .param(date)
                .query(Boolean.class)
                .single();
    }

    /** The time printed on the official report, and when we last read it. */
    public record OfficialRead(Instant reportAt, Instant readAt) {
    }

    public Optional<OfficialRead> officialRead(LocalDate date) {
        return jdbc.sql("""
                        select report_at, read_at from official_report where game_date = ?
                        order by read_at desc limit 1
                        """)
                .param(date)
                .query((row, n) -> new OfficialRead(
                        row.getObject("report_at", OffsetDateTime.class).toInstant(),
                        row.getObject("read_at", OffsetDateTime.class).toInstant()))
                .optional();
    }

    /** Teams playing that date whose official report we do not have. */
    public List<String> teamsWithoutReport(LocalDate date) {
        return jdbc.sql("""
                        select t.abbreviation
                        from game g
                        join team t on t.id in (g.away_team_id, g.home_team_id)
                        left join official_report r on r.team_espn_id = t.espn_id and r.game_date = g.game_date
                        where g.game_date = ? and r.submitted is not true
                        order by g.start_time, t.abbreviation
                        """)
                .param(date)
                .query(String.class)
                .list();
    }

    /**
     * Injured players on a team with a game that date: out first, then by how doubtful, then minutes.
     * The official status wins. ESPN's is used where a team has no report, or where a name on its
     * report could not be matched, so that nobody drops off unnoticed.
     */
    public List<InjuriesDto.Injury> findPlaying(LocalDate date, BigDecimal minimumMinutes) {
        return jdbc.sql("""
                        with playing as (
                            select g.id as game_id, t.espn_id, t.abbreviation, r.submitted, r.unmatched
                            from game g
                            join team t on t.id in (g.away_team_id, g.home_team_id)
                            left join official_report r
                                on r.team_espn_id = t.espn_id and r.game_date = g.game_date
                            where g.game_date = :date
                        ),
                        listed as (
                            select o.player_id, p.abbreviation, p.game_id, o.status, 'nba' as source, o.reason,
                                   i.body_part, i.note, i.reported_at,
                                   o.avg_minutes, o.minutes_games, o.minutes_season
                            from official_status o
                            join playing p on p.espn_id = o.team_espn_id
                            left join injury i on i.player_id = o.player_id
                            where o.game_date = :date and o.status <> 'Available'
                            union all
                            select i.player_id, p.abbreviation, p.game_id, i.status, 'espn', null,
                                   i.body_part, i.note, i.reported_at,
                                   i.avg_minutes, i.minutes_games, i.minutes_season
                            from injury i
                            join playing p on p.espn_id = i.team_espn_id
                            where (p.submitted is not true or p.unmatched > 0)
                              and not exists (select 1 from official_status o
                                              where o.player_id = i.player_id and o.game_date = :date)
                        )
                        select l.*, pl.name
                        from listed l
                        join player pl on pl.id = l.player_id
                        where l.avg_minutes >= :minimum
                        order by case l.status when 'Out' then 0 when 'Doubtful' then 1
                                     when 'Questionable' then 2 when 'Probable' then 4 else 3 end,
                                 l.avg_minutes desc, pl.name
                        """)
                .param("date", date)
                .param("minimum", minimumMinutes)
                .query((row, n) -> {
                    OffsetDateTime reported = row.getObject("reported_at", OffsetDateTime.class);
                    return new InjuriesDto.Injury(
                            row.getLong("player_id"),
                            row.getString("name"),
                            row.getString("abbreviation"),
                            row.getLong("game_id"),
                            row.getString("status"),
                            row.getString("source"),
                            row.getString("reason"),
                            row.getString("body_part"),
                            row.getString("note"),
                            reported == null ? null : reported.toInstant(),
                            row.getBigDecimal("avg_minutes"),
                            row.getInt("minutes_games"),
                            row.getInt("minutes_season"));
                })
                .list();
    }
}
