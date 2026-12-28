package com.valueshark.team;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIf;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.DockerClientFactory;
import org.testcontainers.postgresql.PostgreSQLContainer;

/**
 * Migration, SQL and HTTP together on a real PostgreSQL: a container, or the throwaway database named
 * by TEST_DATABASE_JDBC_URL (with user and password in the URL). Skipped when there is neither.
 */
@SpringBootTest
@AutoConfigureMockMvc
@EnabledIf("databaseAvailable")
class GameApiTest {

    private static final String EXTERNAL = System.getenv("TEST_DATABASE_JDBC_URL");

    static boolean databaseAvailable() {
        return EXTERNAL != null || DockerClientFactory.instance().isDockerAvailable();
    }

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        if (EXTERNAL != null) {
            registry.add("spring.datasource.url", () -> EXTERNAL);
            registry.add("spring.datasource.username", () -> "");
            registry.add("spring.datasource.password", () -> "");
            return;
        }
        PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:18");
        postgres.start(); // Testcontainers removes it when the JVM exits
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
    }

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcClient jdbc;

    @BeforeEach
    void seed() {
        jdbc.sql("truncate game, team, schedule_read restart identity cascade").update();
        jdbc.sql("""
                insert into team (espn_id, abbreviation, name)
                values (24, 'SA', 'San Antonio Spurs'), (18, 'NY', 'New York Knicks')
                """).update();
        jdbc.sql("""
                insert into game (espn_id, game_date, start_time, time_confirmed, status,
                                  away_team_id, home_team_id, away_record, home_record)
                values (401909097, '2026-12-25', '2026-12-25T17:00Z', true, 'STATUS_SCHEDULED', 1, 2, '26-6', null)
                """).update();
        jdbc.sql("insert into schedule_read values ('2026-12-25', '2026-12-25T15:00Z')").update();
    }

    // A date query returns the games scheduled for that day.
    @Test
    void returnsTheDatesGames() throws Exception {
        mvc.perform(get("/api/games").param("date", "2026-12-25"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.readAt").value("2026-12-25T15:00:00Z"))
                .andExpect(jsonPath("$.games.length()").value(1))
                .andExpect(jsonPath("$.games[0].startTime").value("2026-12-25T17:00:00Z"))
                .andExpect(jsonPath("$.games[0].away.abbreviation").value("SA"))
                .andExpect(jsonPath("$.games[0].away.record").value("26-6"))
                .andExpect(jsonPath("$.games[0].home.record").isEmpty());
    }

    // An unread date has no fabricated read timestamp.
    @Test
    void unreadDateHasNoReadTime() throws Exception {
        mvc.perform(get("/api/games").param("date", "2026-12-24"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.readAt").isEmpty())
                .andExpect(jsonPath("$.games.length()").value(0));
    }

    // Invalid dates are rejected before a schedule can be returned.
    @Test
    void rejectsABadDate() throws Exception {
        mvc.perform(get("/api/games").param("date", "today")).andExpect(status().isBadRequest());
    }

    // Both player and team queries must find older matching games before applying the limit.
    @Test
    @Transactional
    void filtersVenueAndOpponentBeforeCountingGames() throws Exception {
        long id = jdbc.sql("insert into player (espn_id, name) values (991, 'Test Player') returning id")
                .query(Long.class).single();
        jdbc.sql("""
                insert into game_log values
                    (901, '2026-12-01', 'NY', 'SA', false, 95, 90),
                    (902, '2026-12-02', 'NY', 'SA', true, 91, 90),
                    (903, '2026-12-03', 'NY', 'BOS', false, 93, 90)
                """).update();
        jdbc.sql("""
                insert into player_log (game_espn_id, team, player_id, minutes)
                select game_espn_id, team, :id, 30 from game_log where game_espn_id in (901, 902, 903)
                """).param("id", id).update();
        for (String target : new String[]{"team=NY", "playerId=" + id}) {
            String url = "/api/log?" + target;
            mvc.perform(get(url + "&opponent=SA&count=1")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.games.length()").value(1))
                    .andExpect(jsonPath("$.games[0].score").value(91));
            mvc.perform(get(url + "&opponent=SA&venue=AWAY&count=1")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.games[0].score").value(95));
            mvc.perform(get(url + "&venue=HOME&count=1")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.games.length()").value(1))
                    .andExpect(jsonPath("$.games[0].score").value(91));
            mvc.perform(get(url + "&venue=AWAY&count=2")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.games.length()").value(2))
                    .andExpect(jsonPath("$.games[0].score").value(93))
                    .andExpect(jsonPath("$.games[1].score").value(95));
            mvc.perform(get(url + "&count=2")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.games[1].score").value(91));
        }
    }

    // An unknown opponent must not look like a valid matchup with zero games.
    @Test
    void rejectsUnknownOpponent() throws Exception {
        mvc.perform(get("/api/log?team=NY&opponent=XYZ")).andExpect(status().isBadRequest());
    }
}
