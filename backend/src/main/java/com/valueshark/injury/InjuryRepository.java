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

    /** Injured players on a team with a game that date, out first, then most minutes. */
    public List<InjuriesDto.Injury> findPlaying(LocalDate date, BigDecimal minimumMinutes) {
        return jdbc.sql("""
                        select p.id, p.name, t.abbreviation, g.id as game_id, i.status, i.body_part, i.note,
                               i.reported_at, i.avg_minutes, i.minutes_games, i.minutes_season
                        from injury i
                        join player p on p.id = i.player_id
                        join team t on t.espn_id = i.team_espn_id
                        join game g on g.game_date = ? and t.id in (g.away_team_id, g.home_team_id)
                        where i.avg_minutes >= ?
                        order by (i.status = 'Out') desc, i.avg_minutes desc, p.name
                        """)
                .param(date)
                .param(minimumMinutes)
                .query((row, n) -> {
                    OffsetDateTime reported = row.getObject("reported_at", OffsetDateTime.class);
                    return new InjuriesDto.Injury(
                            row.getLong("id"),
                            row.getString("name"),
                            row.getString("abbreviation"),
                            row.getLong("game_id"),
                            row.getString("status"),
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
