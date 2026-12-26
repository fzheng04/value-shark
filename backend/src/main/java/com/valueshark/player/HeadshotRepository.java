package com.valueshark.player;

import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class HeadshotRepository {

    private final JdbcClient jdbc;

    public HeadshotRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Long> espnId(long playerId) {
        return jdbc.sql("select espn_id from player where id = ?").param(playerId).query(Long.class).optional();
    }
}
