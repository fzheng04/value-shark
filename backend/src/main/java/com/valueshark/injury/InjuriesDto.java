package com.valueshark.injury;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Injured regulars on teams playing on one date. A null readAt means the injury list was never read,
 * and scheduleLoaded false means we do not know who plays that day.
 */
public record InjuriesDto(Instant readAt, boolean stale, boolean scheduleLoaded, BigDecimal minimumMinutes,
        List<Injury> injuries) {

    /**
     * status, bodyPart and note are the source's own words. minutesSeason is the end year of the
     * season the average comes from.
     */
    public record Injury(long playerId, String name, String team, long gameId, String status, String bodyPart,
            String note, Instant reportedAt, BigDecimal averageMinutes, int minutesGames, int minutesSeason) {
    }
}
