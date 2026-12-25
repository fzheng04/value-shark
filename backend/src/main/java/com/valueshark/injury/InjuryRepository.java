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

    /**
     * Each team playing on :date, with the date of the official report its statuses come from: that
     * day's once the team has filed, else the last one it filed, else null.
     */
    private static final String PLAYING = """
            with playing as (
                select g.id as game_id, g.start_time, t.espn_id, t.abbreviation,
                       coalesce(r.submitted, false) as filed,
                       (select max(f.game_date) from official_report f
                        where f.team_espn_id = t.espn_id and f.submitted and f.game_date <= g.game_date) as status_date
                from game g
                join team t on t.id in (g.away_team_id, g.home_team_id)
                left join official_report r on r.team_espn_id = t.espn_id and r.game_date = g.game_date
                where g.game_date = :date
            )
            """;

    /** Teams playing that date that have not filed, or whose statuses miss a name we could not match. */
    public List<InjuriesDto.TeamNote> teamNotes(LocalDate date) {
        return jdbc.sql(PLAYING + """
                        select p.abbreviation, p.filed, case when not p.filed then p.status_date end as carried_from,
                               coalesce(r.unmatched, 0) as unmatched
                        from playing p
                        left join official_report r on r.team_espn_id = p.espn_id and r.game_date = p.status_date
                        where not p.filed or r.unmatched > 0
                        order by p.start_time, p.abbreviation
                        """)
                .param("date", date)
                .query((row, n) -> new InjuriesDto.TeamNote(
                        row.getString("abbreviation"),
                        row.getBoolean("filed"),
                        row.getObject("carried_from", LocalDate.class),
                        row.getInt("unmatched")))
                .list();
    }

    /**
     * Injured players on a team with a game that date: out first, then by how doubtful, then minutes, with no minutes last.
     * Statuses are the official report's only, and ESPN adds the body part and note. A player who
     * dropped off their team's last report is not listed, and neither is one a later report lists
     * under another team.
     */
    public List<InjuriesDto.Injury> findPlaying(LocalDate date) {
        return jdbc.sql(PLAYING + """
                        select o.player_id, pl.name, p.abbreviation, p.game_id, o.status,
                               case when not p.filed then p.status_date end as carried_from, o.reason,
                               i.body_part, i.note, i.reported_at,
                               o.avg_minutes, o.minutes_games, o.minutes_season
                        from playing p
                        join official_status o on o.team_espn_id = p.espn_id and o.game_date = p.status_date
                        join player pl on pl.id = o.player_id
                        left join injury i on i.player_id = o.player_id
                        where o.status <> 'Available'
                          and not exists (select 1 from official_status newer
                                          where newer.player_id = o.player_id
                                            and newer.game_date > o.game_date and newer.game_date <= :date)
                        order by case o.status when 'Out' then 0 when 'Doubtful' then 1
                                     when 'Questionable' then 2 when 'Probable' then 4 else 3 end,
                                 o.avg_minutes desc nulls last, pl.name
                        """)
                .param("date", date)
                .query((row, n) -> {
                    OffsetDateTime reported = row.getObject("reported_at", OffsetDateTime.class);
                    return new InjuriesDto.Injury(
                            row.getLong("player_id"),
                            row.getString("name"),
                            row.getString("abbreviation"),
                            row.getLong("game_id"),
                            row.getString("status"),
                            row.getObject("carried_from", LocalDate.class),
                            row.getString("reason"),
                            row.getString("body_part"),
                            row.getString("note"),
                            reported == null ? null : reported.toInstant(),
                            row.getBigDecimal("avg_minutes"),
                            row.getObject("minutes_games", Integer.class),
                            row.getObject("minutes_season", Integer.class));
                })
                .list();
    }
}
