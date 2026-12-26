package com.valueshark.live;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Today's best by points + rebounds + assists: a player yet to play ranks on their season average,
 * one playing or finished on what they have today.
 */
final class Leaderboard {

    static final int SIZE = 6;

    /** A player on a team that plays today. The averages are all null for a player with none. */
    record Candidate(long playerId, long sourceId, String name, String team, long gameId, String gameStatus,
            String injuryStatus, Integer season, Integer games, BigDecimal points, BigDecimal rebounds,
            BigDecimal assists, BigDecimal pra) {
    }

    /** What the source says about a game now. box is null if it has not been read. */
    record GameNow(boolean started, LiveDto.BoxScore box) {
    }

    record Ranking(List<LiveDto.Leader> players, List<Long> missingGames) {
    }

    private static final Set<String> CALLED_OFF = Set.of("STATUS_POSTPONED", "STATUS_CANCELED");
    private static final Set<String> MARKED = Set.of("Doubtful", "Questionable", "Probable");

    private Leaderboard() {
    }

    /** games is by our game id. A game not in it is one we know nothing about, so it is left out. */
    static Ranking rank(List<Candidate> candidates, Map<Long, GameNow> games, int season) {
        var leaders = new ArrayList<LiveDto.Leader>();
        var missing = new LinkedHashSet<Long>();
        for (Candidate c : candidates) {
            GameNow game = games.get(c.gameId());
            if (game == null || CALLED_OFF.contains(c.gameStatus())) {
                continue;
            }
            if (!game.started()) {
                if (c.pra() != null && !"Out".equals(c.injuryStatus())) {
                    leaders.add(new LiveDto.Leader(c.playerId(), c.name(), c.team(), c.gameId(), "pre", null,
                            c.pra(), c.points(), c.rebounds(), c.assists(), c.games(), c.season() < season,
                            c.injuryStatus() != null && MARKED.contains(c.injuryStatus()) ? c.injuryStatus() : null));
                }
            } else if (!readable(game.box())) {
                missing.add(c.gameId());
            } else {
                today(c, game.box(), leaders);
            }
        }
        leaders.sort(Comparator.comparing(LiveDto.Leader::pra).reversed().thenComparing(LiveDto.Leader::name));
        return new Ranking(List.copyOf(leaders.subList(0, Math.min(SIZE, leaders.size()))), List.copyOf(missing));
    }

    /** A copy from before tip-off, or one without the three columns, says nothing about today. */
    private static boolean readable(LiveDto.BoxScore box) {
        return box != null && !box.state().equals("pre")
                && box.teams().stream().allMatch(t -> t.columns().containsAll(List.of("PTS", "REB", "AST")));
    }

    /** Adds the player's figures so far. Someone who has not been on the court has none. */
    private static void today(Candidate c, LiveDto.BoxScore box, List<LiveDto.Leader> leaders) {
        for (LiveDto.TeamBox team : box.teams()) {
            for (LiveDto.PlayerLine line : team.players()) {
                if (line.sourceId() != c.sourceId() || line.didNotPlay() || line.stats().isEmpty()) {
                    continue;
                }
                BigDecimal points = stat(team, line, "PTS");
                BigDecimal rebounds = stat(team, line, "REB");
                BigDecimal assists = stat(team, line, "AST");
                if (points != null && rebounds != null && assists != null) {
                    leaders.add(new LiveDto.Leader(c.playerId(), c.name(), c.team(), c.gameId(), box.state(),
                            box.detail(), points.add(rebounds).add(assists), points, rebounds, assists, null,
                            false, null));
                }
                return;
            }
        }
    }

    private static BigDecimal stat(LiveDto.TeamBox team, LiveDto.PlayerLine line, String column) {
        int at = team.columns().indexOf(column);
        String text = at < line.stats().size() ? line.stats().get(at) : "";
        return text.matches("\\d+") ? new BigDecimal(text) : null;
    }
}
