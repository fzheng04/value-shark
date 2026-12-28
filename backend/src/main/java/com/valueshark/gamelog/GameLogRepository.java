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

    public List<GameLogDto.Game> recent(Long playerId, String team, int count, Venue venue, String opponent) {
        // A team result has no individual stats. Keep the same typed columns with an empty join.
        String source = playerId == null
                ? "from game_log g left join player_log p on false where g.team = :target"
                : "from game_log g join player_log p using (game_espn_id, team) where p.player_id = :target";
        String filter = switch (venue) {
            case HOME -> " and g.home";
            case AWAY -> " and not g.home";
            case null -> "";
        };
        if (opponent != null) filter += " and g.opponent = :opponent";
        var query = jdbc.sql("""
                select g.*, p.minutes, p.points, p.rebounds, p.assists, p.steals, p.blocks,
                       p.turnovers, p.fouls, p.offensive_rebounds, p.defensive_rebounds,
                       p.field_goals_made, p.field_goals_attempted, p.three_point_field_goals_made,
                       p.three_point_field_goals_attempted, p.free_throws_made, p.free_throws_attempted,
                       p.plus_minus
                """ + source + filter + " order by g.game_date desc, g.game_espn_id desc limit :count")
                .param("target", playerId == null ? team : playerId)
                .param("count", count);
        if (opponent != null) query.param("opponent", opponent);
        return query.query((r, n) -> new GameLogDto.Game(r.getObject("game_date", LocalDate.class),
                        r.getString("team"), r.getString("opponent"), r.getBoolean("home"),
                        r.getInt("score"), r.getInt("opponent_score"), r.getBigDecimal("minutes"),
                        r.getObject("points", Integer.class), r.getObject("rebounds", Integer.class),
                        r.getObject("assists", Integer.class),
                        r.getObject("steals", Integer.class),
                        r.getObject("blocks", Integer.class),
                        r.getObject("turnovers", Integer.class),
                        r.getObject("fouls", Integer.class),
                        r.getObject("offensive_rebounds", Integer.class),
                        r.getObject("defensive_rebounds", Integer.class),
                        r.getObject("field_goals_made", Integer.class),
                        r.getObject("field_goals_attempted", Integer.class),
                        r.getObject("three_point_field_goals_made", Integer.class),
                        r.getObject("three_point_field_goals_attempted", Integer.class),
                        r.getObject("free_throws_made", Integer.class),
                        r.getObject("free_throws_attempted", Integer.class),
                        r.getObject("plus_minus", Integer.class)))
                .list();
    }
}
