package com.valueshark.injury;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Injured regulars on teams playing on one date. A null readAt means ESPN's list was never read,
 * scheduleLoaded false means we do not know who plays that day, and a null nbaReportAt means no
 * official report is stored for it.
 */
public record InjuriesDto(Instant readAt, boolean stale, boolean scheduleLoaded, BigDecimal minimumMinutes,
        Instant nbaReportAt, List<String> teamsWithoutReport, List<Injury> injuries) {

    /**
     * source is "nba" or "espn" and says whose status this is. reason is the official report's, and
     * bodyPart, note and reportedAt are ESPN's. minutesSeason is the end year of the season the
     * average comes from.
     */
    public record Injury(long playerId, String name, String team, long gameId, String status, String source,
            String reason, String bodyPart, String note, Instant reportedAt, BigDecimal averageMinutes,
            int minutesGames, int minutesSeason) {
    }
}
