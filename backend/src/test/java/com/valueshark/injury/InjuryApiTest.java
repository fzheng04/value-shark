package com.valueshark.injury;

import static org.assertj.core.api.Assertions.assertThat;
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
class InjuryApiTest {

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
        jdbc.sql("truncate official_status, official_report, injury, injury_read, player, game, team, schedule_read restart identity cascade").update();
        jdbc.sql("""
                insert into team (espn_id, abbreviation, name)
                values (13, 'LAL', 'Los Angeles Lakers'), (20, 'PHI', 'Philadelphia 76ers'),
                       (9, 'GS', 'Golden State Warriors')
                """).update();
        jdbc.sql("""
                insert into game (espn_id, game_date, start_time, time_confirmed, status,
                                  away_team_id, home_team_id)
                values (1, '2026-12-25', '2026-12-25T22:00Z', true, 'STATUS_SCHEDULED', 2, 1)
                """).update();
        jdbc.sql("""
                insert into player (espn_id, name)
                values (1, 'Starter'), (2, 'Bench'), (3, 'Idle Team'), (4, 'No Minutes'), (5, 'Cutoff'), (6, 'Questioned')
                """).update();
        jdbc.sql("""
                insert into injury (player_id, team_espn_id, status, avg_minutes, minutes_games, minutes_season)
                values (1, 13, 'Out', 35.9, 25, 2027), (2, 13, 'Out', 23.9, 25, 2027),
                       (3, 9, 'Out', 36.0, 25, 2027), (4, 20, 'Out', null, null, null),
                       (5, 20, 'Out', 24.0, 10, 2026), (6, 20, 'Day-To-Day', 38.0, 25, 2027)
                """).update();
        jdbc.sql("""
                insert into official_report values
                    (13, '2026-12-25', true, 0, '2026-12-25T17:00Z', '2026-12-25T17:30Z'),
                    (20, '2026-12-25', true, 0, '2026-12-25T17:00Z', '2026-12-25T17:30Z')
                """).update();
        jdbc.sql("""
                insert into official_status values
                    (1, '2026-12-25', 13, 'Out', null, 35.9, 25, 2027),
                    (2, '2026-12-25', 13, 'Out', null, 23.9, 25, 2027),
                    (4, '2026-12-25', 20, 'Out', null, null, null, null),
                    (5, '2026-12-25', 20, 'Out', null, 24.0, 10, 2026),
                    (6, '2026-12-25', 20, 'Questionable', null, 38.0, 25, 2027)
                """).update();
        jdbc.sql("insert into schedule_read values ('2026-12-25', '2026-12-25T15:00Z')").update();
        jdbc.sql("insert into injury_read (read_at) values ('2026-12-25T17:00Z')").update();
    }

    // Today's injured players are listed with ruled-out players first.
    @Test
    void listsEveryoneInjuredAndPlayingTodayWithOutFirst() throws Exception {
        mvc.perform(get("/api/injuries"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stale").value(false))
                .andExpect(jsonPath("$.scheduleLoaded").value(true))
                .andExpect(jsonPath("$.injuries.length()").value(5))
                .andExpect(jsonPath("$.injuries[0].name").value("Starter"))
                .andExpect(jsonPath("$.injuries[0].team").value("LAL"))
                .andExpect(jsonPath("$.injuries[0].gameId").value(1))
                .andExpect(jsonPath("$.injuries[1].name").value("Cutoff"))
                .andExpect(jsonPath("$.injuries[2].name").value("Bench"))
                .andExpect(jsonPath("$.injuries[3].name").value("No Minutes"))
                .andExpect(jsonPath("$.injuries[3].averageMinutes").isEmpty())
                .andExpect(jsonPath("$.injuries[4].name").value("Questioned"));
    }

    // The injury list becomes stale after three hours.
    @Test
    void goesStaleAfterThreeHours() throws Exception {
        when(clock.instant()).thenReturn(Instant.parse("2026-12-25T20:00:01Z"));
        mvc.perform(get("/api/injuries")).andExpect(jsonPath("$.stale").value(true));
    }

    // A team without a new filing carries forward only its latest reported players.
    @Test
    void anUnfiledTeamShowsItsLastReportAndNotWhoDroppedOffIt() throws Exception {
        // The Lakers last filed on the 23rd. Bench was on their report of the 21st and then dropped off.
        jdbc.sql("delete from official_status where team_espn_id = 13").update();
        jdbc.sql("update official_report set submitted = false where team_espn_id = 13").update();
        jdbc.sql("""
                insert into official_report values
                    (13, '2026-12-21', true, 0, '2026-12-21T17:00Z', '2026-12-21T17:30Z'),
                    (13, '2026-12-23', true, 0, '2026-12-23T17:00Z', '2026-12-23T17:30Z')
                """).update();
        jdbc.sql("""
                insert into official_status values
                    (2, '2026-12-21', 13, 'Out', null, 23.9, 25, 2027),
                    (1, '2026-12-23', 13, 'Doubtful', null, 35.9, 25, 2027)
                """).update();
        mvc.perform(get("/api/injuries"))
                .andExpect(jsonPath("$.teamNotes.length()").value(1))
                .andExpect(jsonPath("$.teamNotes[0].team").value("LAL"))
                .andExpect(jsonPath("$.teamNotes[0].carriedFrom").value("2026-12-23"))
                .andExpect(jsonPath("$.injuries.length()").value(4))
                .andExpect(jsonPath("$.injuries[?(@.name == 'Bench')]").isEmpty())
                .andExpect(jsonPath("$.injuries[2].name").value("Starter"))
                .andExpect(jsonPath("$.injuries[2].carriedFrom").value("2026-12-23"));
    }

    // Only official statuses appear and unmatched names are counted.
    @Test
    void neverUsesEspnsStatusAndCountsUnmatchedNames() throws Exception {
        jdbc.sql("delete from official_status where team_espn_id = 13").update();
        jdbc.sql("delete from official_report where team_espn_id = 13").update();
        jdbc.sql("update official_report set unmatched = 1").update();
        mvc.perform(get("/api/injuries"))
                .andExpect(jsonPath("$.injuries.length()").value(3))
                .andExpect(jsonPath("$.teamNotes[0].team").value("LAL"))
                .andExpect(jsonPath("$.teamNotes[0].filed").value(false))
                .andExpect(jsonPath("$.teamNotes[0].carriedFrom").isEmpty())
                .andExpect(jsonPath("$.teamNotes[1].unmatched").value(1));
    }

    // The player view clears statuses omitted from the latest filing.
    @Test
    void thePlayerStatusViewDropsAStatusTheLatestReportNoLongerHas() {
        // Bench was on the Lakers' report of the 23rd and is off the one of the 25th
        jdbc.sql("update player set team_id = 1 where espn_id in (1, 2)").update();
        jdbc.sql("delete from official_status where player_id = 2").update();
        jdbc.sql("""
                insert into official_report values
                    (13, '2026-12-23', true, 0, '2026-12-23T17:00Z', '2026-12-23T17:30Z')
                """).update();
        jdbc.sql("""
                insert into official_status values (2, '2026-12-23', 13, 'Out', null, 23.9, 25, 2027)
                """).update();

        assertThat(jdbc.sql("select status from player_status where name = 'Starter'")
                .query(String.class).single()).isEqualTo("Out");
        assertThat(jdbc.sql("select count(*) from player_status where name = 'Bench' and status is null")
                .query(Integer.class).single()).isEqualTo(1);
    }

    // The API identifies an injury list that has never been loaded.
    @Test
    void saysWhenNothingWasRead() throws Exception {
        jdbc.sql("truncate injury_read, schedule_read").update();
        mvc.perform(get("/api/injuries"))
                .andExpect(jsonPath("$.readAt").isEmpty())
                .andExpect(jsonPath("$.scheduleLoaded").value(false));
    }
}
