package com.valueshark.player;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class PlayerRepository {

    private final JdbcClient jdbc;

    public PlayerRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<PlayersDto.Player> rostered() {
        return jdbc.sql("""
                        select s.player_id, s.name, s.team, s.position, s.jersey, s.status, s.reason,
                               s.report_date, a.season, a.games, a.points, a.rebounds, a.assists, a.pra
                        from player_status s
                        left join player_average a on a.player_id = s.player_id
                        where s.team is not null
                        order by s.name
                        """)
                .query((row, n) -> new PlayersDto.Player(
                        row.getLong("player_id"),
                        row.getString("name"),
                        row.getString("team"),
                        row.getString("position"),
                        row.getString("jersey"),
                        row.getString("status"),
                        row.getString("reason"),
                        row.getObject("report_date", LocalDate.class),
                        row.getObject("season", Integer.class),
                        row.getObject("games", Integer.class),
                        row.getObject("points", BigDecimal.class),
                        row.getObject("rebounds", BigDecimal.class),
                        row.getObject("assists", BigDecimal.class),
                        row.getObject("pra", BigDecimal.class)))
                .list();
    }

    /** When the season averages were last loaded. */
    public Optional<Instant> averagesReadAt() {
        return jdbc.sql("select read_at from player_average_read")
                .query((row, n) -> row.getObject("read_at", OffsetDateTime.class).toInstant())
                .optional();
    }
}
