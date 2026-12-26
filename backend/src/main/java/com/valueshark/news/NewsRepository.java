package com.valueshark.news;

import java.sql.Array;
import java.sql.SQLException;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class NewsRepository {

    private final JdbcClient jdbc;

    public NewsRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<Instant> readAt() {
        return jdbc.sql("select read_at from news_read")
                .query((row, n) -> row.getObject("read_at", OffsetDateTime.class).toInstant())
                .optional();
    }

    public List<NewsDto.Item> newest(int limit) {
        return jdbc.sql("""
                        select n.espn_id, n.headline, n.summary, n.url, n.image_url, n.published_at,
                               array(select t.abbreviation from team t
                                     where t.espn_id = any(n.team_espn_ids) order by t.abbreviation) as teams,
                               array(select p.id from player p
                                     where p.espn_id = any(n.athlete_espn_ids) order by p.id) as player_ids
                        from news n
                        order by n.published_at desc, n.espn_id desc
                        limit ?
                        """)
                .param(limit)
                .query((row, n) -> new NewsDto.Item(
                        row.getLong("espn_id"),
                        row.getString("headline"),
                        row.getString("summary"),
                        row.getString("url"),
                        row.getString("image_url"),
                        row.getObject("published_at", OffsetDateTime.class).toInstant(),
                        list(row.getArray("teams"), String.class),
                        list(row.getArray("player_ids"), Long.class)))
                .list();
    }

    private static <T> List<T> list(Array array, Class<T> type) throws SQLException {
        return java.util.Arrays.stream((Object[]) array.getArray()).map(type::cast).toList();
    }
}
