package com.valueshark.gamelog;

import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class GameLogRepository {
    private final JdbcClient jdbc;

    public GameLogRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Instant readAt() {
        return jdbc.sql("select read_at from game_log_read")
                .query((r, n) -> r.getObject(1, OffsetDateTime.class).toInstant()).optional().orElse(null);
    }

    public List<GameLogDto.Game> recent(Long playerId, String team, int count) {
        String query = playerId == null ? """
                select g.*, null::numeric as minutes, null::integer as points,
                       null::integer as rebounds, null::integer as assists
                from game_log g where g.team = :target
                """ : """
                select g.*, p.minutes, p.points, p.rebounds, p.assists
                from player_log p join game_log g using (game_espn_id, team)
                where p.player_id = :target
                """;
        return jdbc.sql(query + " order by game_date desc, game_espn_id desc limit :count")
                .param("target", playerId == null ? team : playerId)
                .param("count", count)
                .query((r, n) -> new GameLogDto.Game(r.getObject("game_date", LocalDate.class),
                        r.getString("team"), r.getString("opponent"), r.getBoolean("home"),
                        r.getInt("score"), r.getInt("opponent_score"), r.getBigDecimal("minutes"),
                        r.getObject("points", Integer.class), r.getObject("rebounds", Integer.class),
                        r.getObject("assists", Integer.class)))
                .list();
    }
}
