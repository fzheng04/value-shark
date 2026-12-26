package com.valueshark.player;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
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
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.DockerClientFactory;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Migration, SQL and HTTP together. Same database rules as GameApiTest. */
@SpringBootTest
@AutoConfigureMockMvc
@EnabledIf("databaseAvailable")
class PlayerApiTest {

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

    @MockitoBean
    private Clock clock;

    @BeforeEach
    void seed() {
        when(clock.instant()).thenReturn(Instant.parse("2026-12-25T18:00:00Z"));
        when(clock.getZone()).thenReturn(ZoneOffset.UTC);
        jdbc.sql("truncate official_status, official_report, injury, player_average, player_average_read,"
                + " player, game, team, schedule_read restart identity cascade").update();
        jdbc.sql("insert into team (espn_id, abbreviation, name) values (13, 'LAL', 'Los Angeles Lakers')").update();
        jdbc.sql("""
                insert into player (espn_id, name, team_id, position, jersey)
                values (1, 'Scorer', 1, 'G', '7'), (2, 'Rookie', 1, 'F', null), (3, 'Unsigned', null, null, null)
                """).update();
        jdbc.sql("""
                insert into player_average (player_id, season, games, points, rebounds, assists, pra)
                values (1, 2027, 25, 30.1, 5.2, 6.3, 41.6)
                """).update();
        jdbc.sql("insert into player_average_read (read_at) values ('2026-12-25T15:00Z')").update();
        jdbc.sql("""
                insert into official_report values
                    (13, '2026-12-23', true, 0, '2026-12-23T17:00Z', '2026-12-23T17:30Z')
                """).update();
        jdbc.sql("""
                insert into official_status values (1, '2026-12-23', 13, 'Questionable', 'Left Ankle', 35.9, 25, 2027)
                """).update();
    }

    // Roster entries include season averages and official injury status.
    @Test
    void listsRosteredPlayersWithAveragesAndReportStatus() throws Exception {
        mvc.perform(get("/api/players"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stale").value(false))
                .andExpect(jsonPath("$.players.length()").value(2))
                .andExpect(jsonPath("$.players[1].name").value("Scorer"))
                .andExpect(jsonPath("$.players[1].team").value("LAL"))
                .andExpect(jsonPath("$.players[1].jersey").value("7"))
                .andExpect(jsonPath("$.players[1].status").value("Questionable"))
                .andExpect(jsonPath("$.players[1].reason").value("Left Ankle"))
                .andExpect(jsonPath("$.players[1].reportDate").value("2026-12-23"))
                .andExpect(jsonPath("$.players[1].games").value(25))
                .andExpect(jsonPath("$.players[1].pra").value(41.6));
    }

    // A player with no appearances has missing statistics rather than zeroes.
    @Test
    void aPlayerWithNoGamesHasNoFigures() throws Exception {
        mvc.perform(get("/api/players"))
                .andExpect(jsonPath("$.players[0].name").value("Rookie"))
                .andExpect(jsonPath("$.players[0].status").isEmpty())
                .andExpect(jsonPath("$.players[0].season").isEmpty())
                .andExpect(jsonPath("$.players[0].pra").isEmpty());
    }

    // The API flags averages older than twelve hours.
    @Test
    void averagesGoStaleAfterTwelveHours() throws Exception {
        when(clock.instant()).thenReturn(Instant.parse("2026-12-26T03:00:01Z"));
        mvc.perform(get("/api/players")).andExpect(jsonPath("$.stale").value(true));
    }

    // The response distinguishes never-loaded averages from stale ones.
    @Test
    void saysWhenAveragesWereNeverRead() throws Exception {
        jdbc.sql("truncate player_average_read").update();
        mvc.perform(get("/api/players"))
                .andExpect(jsonPath("$.readAt").isEmpty())
                .andExpect(jsonPath("$.stale").value(false));
    }
}
