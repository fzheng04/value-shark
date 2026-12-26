package com.valueshark.live;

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

    /** Stats are the source's own text, such as "4-12". We do no arithmetic on them. */
    public record PlayerLine(long sourceId, String name, boolean starter, boolean didNotPlay, List<String> stats) {
    }
}
