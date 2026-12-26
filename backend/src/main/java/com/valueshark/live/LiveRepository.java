package com.valueshark.live;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class LiveRepository {

    private record Ids(long sourceId, long id) {
    }

    private final JdbcClient jdbc;

    public LiveRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** ESPN's game id to ours, for one US Eastern date. */
    public Map<Long, Long> idsBySourceId(LocalDate date) {
        return jdbc.sql("select espn_id, id from game where game_date = ?")
                .param(date)
                .query((row, n) -> new Ids(row.getLong("espn_id"), row.getLong("id")))
                .list().stream()
                .collect(Collectors.toMap(Ids::sourceId, Ids::id));
    }

    /** Everyone rostered on a team that plays on this date. */
    List<Leaderboard.Candidate> candidates(LocalDate date) {
        return jdbc.sql("""
                        select p.id, p.espn_id, p.name, t.abbreviation as team, g.id as game_id,
                               g.status as game_status, s.status as injury_status,
                               a.season, a.games, a.points, a.rebounds, a.assists, a.pra
                        from game g
                        join player p on p.team_id in (g.away_team_id, g.home_team_id)
                        join team t on t.id = p.team_id
                        left join player_status s on s.player_id = p.id
                        left join player_average a on a.player_id = p.id
                        where g.game_date = ?
                        """)
                .param(date)
                .query((row, n) -> new Leaderboard.Candidate(
                        row.getLong("id"),
                        row.getLong("espn_id"),
                        row.getString("name"),
                        row.getString("team"),
                        row.getLong("game_id"),
                        row.getString("game_status"),
                        row.getString("injury_status"),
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

    public Optional<Long> sourceId(long gameId) {
        return jdbc.sql("select espn_id from game where id = ?")
                .param(gameId)
                .query(Long.class)
                .optional();
    }
}
