package com.valueshark.live;

import java.time.LocalDate;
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

    public Optional<Long> sourceId(long gameId) {
        return jdbc.sql("select espn_id from game where id = ?")
                .param(gameId)
                .query(Long.class)
                .optional();
    }
}
