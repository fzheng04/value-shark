package com.valueshark.player;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * Every rostered player.
 *
 * @param readAt when the season averages were read, or null if never
 */
public record PlayersDto(Instant readAt, boolean stale, List<Player> players) {

    /**
     * @param status the word on the last official report the player's team filed, or null if not on it
     * @param season end year of the averages' season. Null, with the figures after it, for no games
     */
    public record Player(long id, String name, String team, String position, String jersey,
            String status, String reason, LocalDate reportDate,
            Integer season, Integer games, BigDecimal points, BigDecimal rebounds, BigDecimal assists,
            BigDecimal pra) {
    }
}
