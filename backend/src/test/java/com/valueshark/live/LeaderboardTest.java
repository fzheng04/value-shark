package com.valueshark.live;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class LeaderboardTest {

    private static final long NOT_STARTED = 1;
    private static final long ON = 2;
    private static final int SEASON = 2027;

    /** A player whose ids are both id, with an average of pra, or none when pra is null. */
    private static Leaderboard.Candidate player(long id, long gameId, String injury, String pra) {
        BigDecimal value = pra == null ? null : new BigDecimal(pra);
        return new Leaderboard.Candidate(id, id, "player " + id, "NY", gameId, "STATUS_SCHEDULED", injury,
                pra == null ? null : SEASON, pra == null ? null : 20, value, value, value, value);
    }

    private static LiveDto.PlayerLine line(long id, boolean sat, String... stats) {
        return new LiveDto.PlayerLine(id, "player " + id, true, sat, List.of(stats));
    }

    private static LiveDto.BoxScore box(LiveDto.PlayerLine... lines) {
        var team = new LiveDto.TeamBox("NY", 0, List.of(), List.of("PTS", "REB", "AST"), List.of(lines), List.of());
        return new LiveDto.BoxScore("in", "4:12 - 3rd", List.of(team));
    }

    private static Map<Long, Leaderboard.GameNow> games(LiveDto.BoxScore started) {
        return Map.of(
                NOT_STARTED, new Leaderboard.GameNow(false, null),
                ON, new Leaderboard.GameNow(true, started));
    }

    // Pregame averages and current game performances share one ranking.
    @Test
    void ranksAveragesAgainstTodaysFigures() {
        var ranking = Leaderboard.rank(
                List.of(player(1, NOT_STARTED, "Questionable", "40.0"), player(2, ON, null, "55.0"),
                        player(3, ON, null, "10.0")),
                games(box(line(2, false, "10", "3", "2"), line(3, false, "30", "10", "5"))), SEASON);

        assertThat(ranking.players()).extracting(LiveDto.Leader::playerId).containsExactly(3L, 1L, 2L);
        var playing = ranking.players().getFirst();
        assertThat(playing.pra()).isEqualByComparingTo("45");
        assertThat(playing.state()).isEqualTo("in");
        assertThat(playing.detail()).isEqualTo("4:12 - 3rd");
        assertThat(playing.games()).isNull();
        var waiting = ranking.players().get(1);
        assertThat(waiting.state()).isEqualTo("pre");
        assertThat(waiting.games()).isEqualTo(20);
        assertThat(waiting.status()).isEqualTo("Questionable");
    }

    // Players without usable figures are excluded from the ranking.
    @Test
    void leavesOutThoseWithNothingToRankOn() {
        var ranking = Leaderboard.rank(
                List.of(player(1, NOT_STARTED, "Out", "50.0"), player(2, NOT_STARTED, null, null),
                        player(3, ON, null, "50.0"), player(4, ON, null, "50.0")),
                games(box(line(3, true))), SEASON);

        assertThat(ranking.players()).isEmpty();
        assertThat(ranking.missingGames()).isEmpty();
    }

    // Missing game data is reported instead of substituting a season average.
    @Test
    void namesAGameWithNoBoxScoreInsteadOfUsingAverages() {
        var ranking = Leaderboard.rank(List.of(player(1, ON, null, "50.0")), games(null), SEASON);

        assertThat(ranking.players()).isEmpty();
        assertThat(ranking.missingGames()).containsExactly(ON);
    }

    // Only the six highest-ranked players appear.
    @Test
    void keepsTheSixBest() {
        var candidates = new ArrayList<Leaderboard.Candidate>();
        for (int id = 1; id <= 8; id++) {
            candidates.add(player(id, NOT_STARTED, null, id + ".0"));
        }

        assertThat(Leaderboard.rank(candidates, games(null), SEASON).players())
                .extracting(LiveDto.Leader::playerId).containsExactly(8L, 7L, 6L, 5L, 4L, 3L);
    }
}
