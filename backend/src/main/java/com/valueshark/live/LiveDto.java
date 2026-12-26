package com.valueshark.live;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** What the stream sends. A null readAt means the source could not be read at all. */
public final class LiveDto {

    private LiveDto() {
    }

    /** state is "pre", "in" or "post". detail is the source's clock text, such as "1:11 - 1st". */
    public record Score(long gameId, String state, String detail, int awayScore, int homeScore) {
    }

    public record Scores(String sport, Instant readAt, boolean stale, List<Score> games) {
    }

    public record Box(long gameId, String sport, Instant readAt, boolean stale, BoxScore box) {
    }

    /** teams holds the away team first. */
    public record BoxScore(String state, String detail, List<TeamBox> teams) {
    }

    /** periods are the points by period. columns name the values in each player's stats and in totals. */
    public record TeamBox(String abbreviation, int score, List<String> periods, List<String> columns,
            List<PlayerLine> players, List<String> totals) {
    }

    /**
     * One row of the leaderboard. Before tip-off the figures are season averages over games games. Once
     * the game starts they are today's so far, and games is null. status is only given before tip-off.
     */
    public record Leader(long playerId, String name, String team, long gameId, String state, String detail,
            BigDecimal pra, BigDecimal points, BigDecimal rebounds, BigDecimal assists, Integer games,
            boolean lastSeason, String status) {
    }

    /**
     * A null readAt means the scores could not be read, so nobody can be ranked. missingGames have
     * started but have no box score, so their players are left out.
     */
    public record Leaders(String sport, Instant readAt, boolean stale, boolean averagesLoaded,
            List<Leader> players, List<Long> missingGames) {
    }

    /** Stats are the source's own text, such as "4-12". */
    public record PlayerLine(long sourceId, String name, boolean starter, boolean didNotPlay, List<String> stats) {
    }
}
