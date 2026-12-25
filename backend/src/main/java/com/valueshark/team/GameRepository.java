package com.valueshark.team;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class GameRepository {

    private final JdbcClient jdbc;

    public GameRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Instant> readAt(LocalDate date) {
        return jdbc.sql("select read_at from schedule_read where game_date = ?")
                .param(date)
                .query((row, n) -> row.getObject("read_at", OffsetDateTime.class).toInstant())
                .optional();
    }

    public List<GamesDto.Game> findByDate(LocalDate date) {
        return jdbc.sql("""
                        select g.id, g.start_time, g.time_confirmed, g.status,
                               a.abbreviation as away_abbreviation, a.name as away_name, g.away_record,
                               h.abbreviation as home_abbreviation, h.name as home_name, g.home_record
                        from game g
                        join team a on a.id = g.away_team_id
                        join team h on h.id = g.home_team_id
                        where g.game_date = ?
                        order by g.start_time, g.id
                        """)
                .param(date)
                .query((row, n) -> new GamesDto.Game(
                        row.getLong("id"),
                        row.getObject("start_time", OffsetDateTime.class).toInstant(),
                        row.getBoolean("time_confirmed"),
                        row.getString("status"),
                        side(row, "away"),
                        side(row, "home")))
                .list();
    }

    private static GamesDto.Side side(ResultSet row, String side) throws SQLException {
        return new GamesDto.Side(
                row.getString(side + "_abbreviation"),
                row.getString(side + "_name"),
                row.getString(side + "_record"));
    }
}
