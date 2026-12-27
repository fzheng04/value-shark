package com.valueshark.gamelog;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record GameLogDto(Instant readAt, boolean stale, List<Game> games) {
    public record Game(LocalDate date, String team, String opponent, boolean home, int score,
            int opponentScore, BigDecimal minutes, Integer points, Integer rebounds, Integer assists) {}
}
